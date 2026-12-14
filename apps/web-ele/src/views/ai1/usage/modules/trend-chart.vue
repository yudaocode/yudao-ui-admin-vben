<script lang="ts" setup>
import type { EChartsOption, EchartsUIType } from '@vben/plugins/echarts';

import type { AiUsageReqVO, AiUsageTrendRespVO } from '#/api/ai1/usage';

import { computed, nextTick, ref, shallowRef, watch } from 'vue';

import { AiUsageGranularityEnum } from '@vben/constants';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { formatDateWithPattern } from '@vben/utils';

import dayjs from 'dayjs';
import {
  ElCard,
  ElEmpty,
  ElRadioButton,
  ElRadioGroup,
  ElTabPane,
  ElTabs,
} from 'element-plus';

import { getUsageTrendList } from '#/api/ai1/usage';
import { formatUsageRate, formatUsageTokens } from '#/views/ai1/utils';

/** AI 用量分析：趋势 */
defineOptions({ name: 'AiUsageTrendChart' });

const props = defineProps<{
  queryParams: AiUsageReqVO; // 搜索条件
}>();

const trendTab = ref<'request' | 'token' | 'user'>('user'); // 趋势页签
const granularity = ref<string>(AiUsageGranularityEnum.DAY); // 统计粒度
const loading = ref(false);
const error = ref(false); // 是否加载失败
const list = ref<AiUsageTrendRespVO[]>([]); // 趋势数据
const loaded = shallowRef<{ beginTime?: string[]; granularity: string }>({
  granularity: AiUsageGranularityEnum.DAY,
}); // 已加载数据对应的粒度与时间范围：切换粒度后、新数据返回前，横轴仍按旧数据展示

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

/** 趋势时间点转为本地时间戳：后端返回 yyyy-MM-dd 或 yyyy-MM-dd HH:00，按本地时区解析，避免日期被当成 UTC */
function parseTime(time: string) {
  return dayjs(time).valueOf();
}

const empty = computed(
  () =>
    list.value.length === 0 ||
    list.value.every(
      (item) => !item.messageCount && !item.requestCount && !item.sessionCount,
    ),
);

const options = computed<EChartsOption>(() => {
  const trends = list.value;
  const { granularity: loadedGranularity, beginTime } = loaded.value;
  const hour = loadedGranularity === AiUsageGranularityEnum.HOUR;
  const unit = hour ? 'hour' : 'day';
  const interval = (hour ? 1 : 24) * 3600 * 1000; // 一个时间点覆盖的时长，单位：毫秒
  const timeFormat = hour ? 'YYYY-MM-DD HH:00' : 'YYYY-MM-DD';
  // 时间轴：后端超过 1000 个点时只返回有数据的时间点，跨度大时按真实时间排布，而不是等距；
  // 范围取本次查询的起止，并各留半个时间点，首尾的柱子不被截断
  const min = beginTime?.[0]
    ? dayjs(beginTime[0]).startOf(unit).valueOf() - interval / 2
    : undefined;
  const max = beginTime?.[1]
    ? dayjs(beginTime[1]).startOf(unit).valueOf() + interval / 2
    : undefined;
  // 缺失的值保留为 null：折线断开、柱子留空，不把未知画成 0
  const pick = (key: keyof AiUsageTrendRespVO) =>
    trends.map((item) => [
      parseTime(item.time),
      (item[key] as null | number | undefined) ?? null,
    ]);
  const line = (
    name: string,
    key: keyof AiUsageTrendRespVO,
    extra: object = {},
  ) => ({
    name,
    type: 'line' as const,
    smooth: true,
    data: pick(key),
    ...extra,
  });
  const tokenBar = (name: string, key: keyof AiUsageTrendRespVO) => ({
    name,
    type: 'bar' as const,
    stack: 'token',
    barMaxWidth: 32,
    data: pick(key),
    tooltip: {
      valueFormatter: (value: any) => formatUsageTokens(value as null | number),
    },
  });
  let series: any[];
  let yAxis: EChartsOption['yAxis'];
  if (trendTab.value === 'user') {
    series = [
      line('活跃用户', 'activeUserCount'),
      line('会话数', 'sessionCount'),
      line('消息数', 'messageCount'),
    ];
    yAxis = [{ type: 'value', name: '数量', minInterval: 1 }];
  } else if (trendTab.value === 'token') {
    series = [
      tokenBar('输入 Token', 'inputTokens'),
      tokenBar('输出 Token', 'outputTokens'),
      line('缓存命中率', 'cacheHitRate', {
        yAxisIndex: 1,
        connectNulls: false,
        tooltip: {
          valueFormatter: (value: any) =>
            formatUsageRate(value as null | number),
        },
      }),
    ];
    // 右轴固定 0~100%：图例隐藏命中率或某段全为空时，刻度也不会漂移
    yAxis = [
      {
        type: 'value',
        name: 'Token',
        axisLabel: { formatter: (value: number) => formatUsageTokens(value) },
      },
      {
        type: 'value',
        name: '命中率',
        min: 0,
        max: 100,
        axisLabel: { formatter: '{value}%' },
        splitLine: { show: false },
      },
    ];
  } else {
    series = [line('请求数', 'requestCount'), line('失败数', 'failCount')];
    yAxis = [{ type: 'value', name: '请求', minInterval: 1 }];
  }
  return {
    tooltip: { trigger: 'axis' },
    legend: { data: series.map((item) => item.name), bottom: 0 },
    grid: { left: 60, right: 60, bottom: 60, top: 40 },
    xAxis: {
      type: 'time',
      min,
      max,
      minInterval: interval,
      axisLabel: {
        formatter: (value: number) =>
          formatDateWithPattern(value, hour ? 'MM-DD HH:mm' : 'MM-DD'),
        hideOverlap: true,
      },
      // Tooltip 标题：吸附到最近的时间点，按统计粒度展示，而不是鼠标所在的任意时刻
      axisPointer: {
        snap: true,
        label: {
          formatter: ({ value }: any) =>
            formatDateWithPattern(value as number, timeFormat),
        },
      },
    },
    yAxis,
    series,
  } as EChartsOption;
}); // 趋势图配置

/** 渲染趋势图：加载失败或无数据时不渲染 */
watch(
  [options, empty, error],
  async () => {
    if (error.value || empty.value) {
      return;
    }
    await nextTick();
    await renderEcharts(options.value);
  },
  { flush: 'post' },
);

/** 加载趋势 */
async function loadData() {
  if (loading.value) {
    return;
  }
  loading.value = true;
  error.value = false;
  const params = { ...props.queryParams, granularity: granularity.value };
  try {
    list.value = await getUsageTrendList(params);
    loaded.value = {
      granularity: params.granularity,
      beginTime: params.beginTime,
    };
  } catch {
    error.value = true;
    list.value = [];
  } finally {
    loading.value = false;
  }
}

defineExpose({ loadData, loading });
</script>

<template>
  <ElCard shadow="never">
    <!-- 按日 / 按小时：放在标题行右侧 -->
    <template #header>
      <div class="flex items-center justify-between">
        <span class="text-base font-semibold">趋势</span>
        <ElRadioGroup
          v-model="granularity"
          size="small"
          :disabled="loading"
          @change="loadData"
        >
          <ElRadioButton :value="AiUsageGranularityEnum.DAY">
            按日
          </ElRadioButton>
          <ElRadioButton :value="AiUsageGranularityEnum.HOUR">
            按小时
          </ElRadioButton>
        </ElRadioGroup>
      </div>
    </template>
    <ElTabs v-model="trendTab" class="mb-2">
      <ElTabPane label="用户与会话" name="user" />
      <ElTabPane label="Token" name="token" />
      <ElTabPane label="请求" name="request" />
    </ElTabs>
    <div v-loading="loading">
      <ElEmpty
        v-if="error"
        description="趋势暂不可用，请稍后重试"
        :image-size="80"
      />
      <ElEmpty
        v-else-if="empty"
        description="范围内暂无记录，请调整筛选条件"
        :image-size="80"
      />
      <EchartsUI v-else ref="chartRef" height="320px" />
    </div>
  </ElCard>
</template>

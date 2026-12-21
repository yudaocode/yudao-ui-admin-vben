<!-- AI 首页：我的使用概览 -->
<script lang="ts" setup>
import type { EChartsOption, EchartsUIType } from '@vben/plugins/echarts';

import type { AiUsageMyRespVO } from '#/api/ai/usage';

import { computed, nextTick, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { AI_HOME_USAGE_DAYS } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { usePreferences } from '@vben/preferences';
import { formatDateWithPattern, formatRatioAsPercent } from '@vben/utils';

import {
  Button,
  Divider,
  Empty,
  RadioButton,
  RadioGroup,
  Spin,
  Tag,
  Tooltip,
} from 'antdv-next';
import dayjs from 'dayjs';

import { getUsageMy } from '#/api/ai/usage';
import {
  formatHomeAgentName,
  formatHomeDelta,
  formatHomeTokens,
} from '#/views/ai/utils';

import { CHART_COLORS } from '../utils';

defineOptions({ name: 'AiHomeUsage' });

const router = useRouter();
const { hasAccessByCodes } = useAccess();
const { isDark } = usePreferences();

const SHARE_TOP_SIZE = 4; // Agent 消息占比单独展示的个数，其余合并为「其他」

const usageDays = ref<number>(AI_HOME_USAGE_DAYS[0]); // 统计天数
const usageLoading = ref(false); // 使用概览的加载中
const usageError = ref(false); // 使用概览是否加载失败
const usage = ref<AiUsageMyRespVO>(); // 使用概览

const trendChartRef = ref<EchartsUIType>();
const shareChartRef = ref<EchartsUIType>();
const { renderEcharts: renderTrendChart } = useEcharts(trendChartRef);
const { renderEcharts: renderShareChart } = useEcharts(shareChartRef);

const usageRoute = computed(() => {
  if (router.hasRoute('AiUsage')) {
    return {
      name: 'AiUsage',
    };
  }
  const matched = router
    .getRoutes()
    .find(
      (item) => item.path.startsWith('/ai/') && item.path.endsWith('/usage'),
    );
  return matched ? { path: matched.path } : { name: 'AiUsage' };
}); // 用量分析路由：优先按路由名 AiUsage，未命名时兼容已注册的 /ai/*usage 路径

const canOpenUsage = computed(() => hasAccessByCodes(['ai:usage:query']));

/** 加载使用概览 */
async function getUsage() {
  if (usageLoading.value) {
    return;
  }
  usageLoading.value = true;
  try {
    usage.value = await getUsageMy(usageDays.value);
    usageError.value = false;
  } catch {
    usage.value = undefined;
    usageError.value = true;
  } finally {
    usageLoading.value = false;
  }
}

const usageMetrics = computed(() => {
  const data = usage.value;
  const days = usageDays.value;
  const unknownCount = data?.unknownUsageCount || 0;
  const agents = data?.agents || [];
  return [
    {
      label: '会话数',
      help: '统计范围内产生对话请求的会话，按会话去重',
      value: (data?.sessionCount ?? 0).toLocaleString(),
      tip: `较前 ${days} 天`,
      delta: formatHomeDelta(
        data?.sessionCount ?? 0,
        data?.previousSessionCount ?? 0,
        false,
      ),
    },
    {
      label: '消息数',
      help: '统计范围内的用户消息与助手消息合计',
      value: (data?.messageCount ?? 0).toLocaleString(),
      tip: `较前 ${days} 天`,
      delta: formatHomeDelta(
        data?.messageCount ?? 0,
        data?.previousMessageCount ?? 0,
        true,
      ),
    },
    {
      label: 'Token 合计',
      help: `只累加对话请求中用量已知的部分${
        unknownCount > 0 ? `，另有 ${unknownCount} 次请求未取得用量` : ''
      }`,
      value: formatHomeTokens(data?.totalTokens),
      tip: `输入 ${formatHomeTokens(data?.inputTokens)} / 输出 ${formatHomeTokens(data?.outputTokens)}`,
    },
    {
      label: '使用 Agent',
      help: '统计范围内有消息的 Agent 个数',
      value: agents.length.toLocaleString(),
      unit: '个',
      tip:
        agents.length > 0
          ? `最多：${formatHomeAgentName(agents[0]!.agentId, agents[0]!.agentName)}`
          : '暂无使用记录',
    },
  ] as {
    delta?: string;
    help: string;
    label: string;
    tip: string;
    unit?: string;
    value: string;
  }[];
});

const trendEmpty = computed(
  () => !usage.value || usage.value.trends.every((item) => !item.messageCount),
);

const trendOptions = computed<EChartsOption>(() => {
  const trends = usage.value?.trends || [];
  const today = dayjs().format('YYYY-MM-DD');
  const splitColor = isDark.value ? '#2d3039' : '#ebeef5';
  const axisColor = isDark.value ? '#3a3e4a' : '#e4e7ed';
  return {
    grid: { left: 8, right: 20, top: 16, bottom: 4, containLabel: true },
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        const trend = trends[params[0]?.dataIndex];
        return trend
          ? `${trend.time}<br/>消息数：${trend.messageCount} 条<br/>会话数：${trend.sessionCount} 个`
          : '';
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trends.map((item) =>
        item.time === today ? '今天' : item.time.slice(5),
      ),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: axisColor } },
      axisLabel: { color: '#909399' },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { color: '#909399' },
      splitLine: { lineStyle: { type: 'dashed', color: splitColor } },
    },
    series: [
      {
        name: '消息数',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: { color: CHART_COLORS[0] },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(64, 158, 255, 0.24)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.02)' },
            ],
          },
        },
        data: trends.map((item) => item.messageCount),
      },
    ],
  };
}); // 消息趋势

const agentShares = computed(() => {
  const agents = usage.value?.agents || [];
  const total = agents.reduce((sum, item) => sum + item.messageCount, 0);
  if (total <= 0) {
    return [];
  }
  const top = agents.slice(0, SHARE_TOP_SIZE).map((item) => ({
    key: String(item.agentId),
    name: formatHomeAgentName(item.agentId, item.agentName),
    messageCount: item.messageCount,
  }));
  const rest = agents.slice(SHARE_TOP_SIZE);
  if (rest.length > 0) {
    top.push({
      key: 'other',
      name: `其他 ${rest.length} 个`,
      messageCount: rest.reduce((sum, item) => sum + item.messageCount, 0),
    });
  }
  return top.map((item, index) => ({
    ...item,
    color: CHART_COLORS[index]!,
    percent: `${formatRatioAsPercent(item.messageCount, total, 1)}%`,
  }));
}); // Agent 消息占比：前几个单独展示，其余合并为「其他」

const shareOptions = computed<EChartsOption>(() => {
  const shares = agentShares.value;
  const total = shares.reduce((sum, item) => sum + item.messageCount, 0);
  return {
    tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 条（{d}%）' },
    title: {
      text: total.toLocaleString(),
      subtext: '条消息',
      left: 'center',
      top: '36%',
      textStyle: {
        fontSize: 22,
        fontWeight: 600,
        color: isDark.value ? '#e5e7eb' : '#303133',
      },
      subtextStyle: { fontSize: 12, color: '#909399' },
      itemGap: 4,
    },
    series: [
      {
        type: 'pie',
        radius: ['66%', '90%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: false,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: {
          borderColor: isDark.value ? '#1c1e23' : '#fff',
          borderWidth: 2,
        },
        data: shares.map((item) => ({
          name: item.name,
          value: item.messageCount,
          itemStyle: { color: item.color },
        })),
      },
    ],
  };
}); // Agent 消息占比环图

watch(
  [trendOptions, trendEmpty, usageError],
  async () => {
    if (usageError.value || trendEmpty.value) {
      return;
    }
    await nextTick();
    await renderTrendChart(trendOptions.value);
  },
  { flush: 'post' },
);

watch(
  [shareOptions, agentShares, usageError],
  async () => {
    if (usageError.value || agentShares.value.length === 0) {
      return;
    }
    await nextTick();
    await renderShareChart(shareOptions.value);
  },
  { flush: 'post' },
);

defineExpose({ getUsage });
</script>

<template>
  <!-- 使用概览：只统计当前用户 -->
  <div class="mb-3 mt-1 flex flex-wrap items-center gap-y-2">
    <span class="text-base font-semibold text-foreground">使用概览</span>
    <Tag class="!m-0 !ml-2.5">我的</Tag>
    <span v-if="usage" class="ml-3 text-[13px] text-muted-foreground">
      {{ formatDateWithPattern(usage.beginTime, 'YYYY-MM-DD') }} 至
      {{ formatDateWithPattern(usage.endTime, 'YYYY-MM-DD') }}
    </span>
    <div class="ml-auto flex items-center">
      <RadioGroup
        v-model:value="usageDays"
        button-style="solid"
        :disabled="usageLoading"
        @change="getUsage"
      >
        <RadioButton
          v-for="days in AI_HOME_USAGE_DAYS"
          :key="days"
          :value="days"
        >
          近 {{ days }} 天
        </RadioButton>
      </RadioGroup>
      <Tooltip title="刷新" placement="top">
        <Button
          class="ml-3 flex items-center justify-center !px-2.5"
          :disabled="usageLoading"
          :loading="usageLoading"
          aria-label="刷新使用概览"
          @click="getUsage"
        >
          <IconifyIcon
            v-if="!usageLoading"
            icon="lucide:refresh-cw"
            class="size-4"
          />
        </Button>
      </Tooltip>
      <Button
        v-if="canOpenUsage"
        type="link"
        size="small"
        class="ml-4 flex items-center !px-0"
        @click="router.push(usageRoute)"
      >
        用量分析
        <IconifyIcon icon="lucide:chevron-right" class="ml-0.5 size-3.5" />
      </Button>
    </div>
  </div>

  <Spin :spinning="usageLoading">
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <!-- 指标与消息趋势 -->
      <div class="ai-home-card h-full p-6 pt-5 lg:col-span-2">
        <Empty
          v-if="usageError"
          :styles="{ image: { height: '72px' } }"
          description="使用概览暂不可用，请稍后重试"
          class="flex min-h-[300px] flex-col justify-center"
        />
        <template v-else>
          <div class="grid grid-cols-2 gap-y-4 md:grid-cols-4">
            <div
              v-for="(metric, index) in usageMetrics"
              :key="metric.label"
              class="ai-home-metric min-w-0"
              :class="{ 'is-first': index === 0 }"
            >
              <div class="flex items-center text-[13px] text-muted-foreground">
                {{ metric.label }}
                <Tooltip :title="metric.help" placement="top">
                  <IconifyIcon
                    icon="lucide:circle-help"
                    class="ml-1 size-3.5 cursor-help"
                  />
                </Tooltip>
              </div>
              <div class="mt-1.5 truncate text-foreground">
                <span class="text-[26px] font-semibold">
                  {{ metric.value }}
                </span>
                <span
                  v-if="metric.unit"
                  class="ml-1 text-[13px] text-muted-foreground"
                >
                  {{ metric.unit }}
                </span>
              </div>
              <div class="mt-0.5 truncate text-xs text-muted-foreground">
                {{ metric.tip }}
                <span
                  v-if="metric.delta"
                  class="ml-1"
                  :class="{
                    'text-emerald-600': metric.delta.startsWith('+'),
                    'text-destructive': metric.delta.startsWith('-'),
                  }"
                >
                  {{ metric.delta }}
                </span>
              </div>
            </div>
          </div>
          <Divider class="!my-4" />
          <div class="mb-1 flex items-center">
            <span class="text-sm font-semibold text-foreground">消息趋势</span>
            <span class="ml-2.5 text-xs text-muted-foreground">
              每日会话消息数（条）
            </span>
          </div>
          <Empty
            v-if="trendEmpty"
            :styles="{ image: { height: '72px' } }"
            :description="`近 ${usageDays} 天暂无会话消息`"
            class="flex h-[200px] flex-col justify-center !my-0"
          />
          <EchartsUI v-else ref="trendChartRef" height="200px" />
        </template>
      </div>

      <!-- Agent 消息占比 -->
      <div class="ai-home-card h-full p-6 pt-5">
        <div class="mb-2 flex items-center">
          <span class="text-sm font-semibold text-foreground">
            Agent 消息占比
          </span>
          <span class="ml-auto text-xs text-muted-foreground">
            近 {{ usageDays }} 天
          </span>
        </div>
        <Empty
          v-if="usageError || agentShares.length === 0"
          :styles="{ image: { height: '72px' } }"
          :description="
            usageError
              ? '暂不可用，请稍后重试'
              : `近 ${usageDays} 天暂无会话消息`
          "
          class="flex min-h-[260px] flex-col justify-center"
        />
        <template v-else>
          <EchartsUI ref="shareChartRef" height="170px" />
          <div class="mt-2">
            <div
              v-for="share in agentShares"
              :key="share.key"
              class="flex items-center py-1 text-[13px]"
            >
              <span
                class="mr-2 size-2 shrink-0 rounded-full"
                :style="{ backgroundColor: share.color }"
              ></span>
              <span class="min-w-0 flex-1 truncate text-muted-foreground">
                {{ share.name }}
              </span>
              <span class="ml-2 shrink-0 font-medium text-foreground">
                {{ share.messageCount.toLocaleString() }}
              </span>
              <span class="w-[52px] shrink-0 text-right text-muted-foreground">
                {{ share.percent }}
              </span>
            </div>
          </div>
        </template>
      </div>
    </div>
  </Spin>
</template>

<style scoped>
.ai-home-metric {
  padding-left: 20px;
  border-left: 1px solid hsl(var(--border));
}

@media (width <= 767.9px) {
  .ai-home-metric:nth-child(odd) {
    padding-left: 0;
    border-left: none;
  }
}

.ai-home-metric.is-first {
  padding-left: 0;
  border-left: none;
}
</style>

<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { IotStatisticsSummaryRespVO } from '#/api/iot/statistics';

import { computed, nextTick, onMounted, ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { ElCard, ElCol, ElEmpty, ElRow } from 'element-plus';

import { getDeviceStateGaugeChartOptions } from '../chart-options';

defineOptions({ name: 'DeviceStateCountCard' });

const props = defineProps<{
  loading?: boolean;
  statsData: IotStatisticsSummaryRespVO;
}>();

const deviceOnlineChartRef = ref<EchartsUIType>();
const deviceOfflineChartRef = ref<EchartsUIType>();
const deviceInactiveChartRef = ref<EchartsUIType>();

const { renderEcharts: renderOnlineChart } = useEcharts(deviceOnlineChartRef);
const { renderEcharts: renderOfflineChart } = useEcharts(deviceOfflineChartRef);
const { renderEcharts: renderInactiveChart } = useEcharts(
  deviceInactiveChartRef,
);

const hasData = computed(() => {
  if (!props.statsData) {
    return false;
  }
  return props.statsData.deviceCount !== -1;
});

/** 初始化图表 */
async function initCharts() {
  if (!hasData.value) {
    return;
  }

  await nextTick();
  const max = props.statsData.deviceCount || 100;
  // 在线设备
  await renderOnlineChart(
    getDeviceStateGaugeChartOptions(
      props.statsData.deviceOnlineCount,
      max,
      '#52c41a',
      '在线设备',
    ),
  );
  // 离线设备
  await renderOfflineChart(
    getDeviceStateGaugeChartOptions(
      props.statsData.deviceOfflineCount,
      max,
      '#ff4d4f',
      '离线设备',
    ),
  );
  // 待激活设备
  await renderInactiveChart(
    getDeviceStateGaugeChartOptions(
      props.statsData.deviceInactiveCount,
      max,
      '#1890ff',
      '待激活设备',
    ),
  );
}

watch(
  () => props.statsData,
  () => {
    initCharts();
  },
  { deep: true },
);

/** 初始化 */
onMounted(initCharts);
</script>

<template>
  <ElCard header="设备状态统计" v-loading="loading" class="h-full">
    <div
      v-if="loading && !hasData"
      class="flex h-[300px] items-center justify-center"
    >
      <ElEmpty description="加载中..." />
    </div>
    <div
      v-else-if="!hasData"
      class="flex h-[300px] items-center justify-center"
    >
      <ElEmpty description="暂无数据" />
    </div>
    <ElRow v-else class="h-[280px]">
      <ElCol :span="8" class="flex items-center justify-center">
        <EchartsUI ref="deviceOnlineChartRef" class="h-[250px] w-full" />
      </ElCol>
      <ElCol :span="8" class="flex items-center justify-center">
        <EchartsUI ref="deviceOfflineChartRef" class="h-[250px] w-full" />
      </ElCol>
      <ElCol :span="8" class="flex items-center justify-center">
        <EchartsUI ref="deviceInactiveChartRef" class="h-[250px] w-full" />
      </ElCol>
    </ElRow>
  </ElCard>
</template>

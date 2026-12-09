<script lang="ts" setup>
import type { EChartsOption, EchartsUIType } from '@vben/plugins/echarts';

import type {
  ErpPurchaseSummaryRespVO,
  ErpPurchaseTimeSummaryRespVO,
} from '#/api/erp/statistics/purchase';
import type {
  ErpSaleSummaryRespVO,
  ErpSaleTimeSummaryRespVO,
} from '#/api/erp/statistics/sale';

import { onMounted, ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { ElCard } from 'element-plus';

import {
  getPurchaseSummary,
  getPurchaseTimeSummary,
} from '#/api/erp/statistics/purchase';
import { getSaleSummary, getSaleTimeSummary } from '#/api/erp/statistics/sale';

interface Props {
  title: string;
  type?: 'purchase' | 'sale';
}

const props = withDefaults(defineProps<Props>(), {
  type: 'sale',
});

const saleSummary = ref<ErpSaleSummaryRespVO>();
const saleTimeSummaryList = ref<ErpSaleTimeSummaryRespVO[]>();
async function getSaleStatistics() {
  saleSummary.value = await getSaleSummary();
  saleTimeSummaryList.value = await getSaleTimeSummary();
}

const purchaseSummary = ref<ErpPurchaseSummaryRespVO>();
const purchaseTimeSummaryList = ref<ErpPurchaseTimeSummaryRespVO[]>();
async function getPurchaseStatistics() {
  purchaseSummary.value = await getPurchaseSummary();
  purchaseTimeSummaryList.value = await getPurchaseTimeSummary();
}

const currentTimeSummaryList = ref<Array<{ price: number; time: string }>>(); // 当前类型的时段数据

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const lineChartOptions: EChartsOption = {
  grid: {
    left: 20,
    right: 20,
    bottom: 20,
    top: 80,
    containLabel: true,
  },
  legend: {
    top: 50,
  },
  series: [
    {
      name: '金额',
      type: 'line',
      smooth: true,
      areaStyle: {},
      data: [],
    },
  ],
  toolbox: {
    feature: {
      dataZoom: {
        yAxisIndex: false,
      },
      brush: {
        type: ['lineX', 'clear'],
      },
      saveAsImage: {
        show: true,
        name: props.title,
      },
    },
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'cross',
    },
    padding: [5, 10],
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    axisTick: {
      show: false,
    },
    data: [],
  },
  yAxis: {
    axisTick: {
      show: false,
    },
  },
};

/** 初始化数据 */
async function initData() {
  if (props.type === 'sale') {
    await getSaleStatistics();
    currentTimeSummaryList.value = saleTimeSummaryList.value;
  } else {
    await getPurchaseStatistics();
    currentTimeSummaryList.value = purchaseTimeSummaryList.value;
  }
}

/** 监听数据变化并更新图表 */
watch(
  () => currentTimeSummaryList.value,
  (val) => {
    if (!val || val.length === 0) {
      return;
    }
    const xAxisData = val.map((item) => item.time);
    const seriesData = val.map((item) => item.price);
    const options = {
      ...lineChartOptions,
      xAxis: {
        ...lineChartOptions.xAxis,
        data: xAxisData,
      },
      series: [
        {
          ...(lineChartOptions.series as any)[0],
          data: seriesData,
        },
      ],
    };
    renderEcharts(options);
  },
  { immediate: true },
);

/** 初始化 */
onMounted(() => {
  initData();
});
</script>

<template>
  <ElCard>
    <template #header>
      <span>{{ title }}</span>
    </template>
    <!-- 折线图 -->
    <EchartsUI ref="chartRef" />
  </ElCard>
</template>

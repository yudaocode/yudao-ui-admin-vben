<!-- 财务首页 -->
<script lang="ts" setup>
import type {
  FmsHomeMetricDetailRespVO,
  FmsHomeMetricRespVO,
  FmsHomeRespVO,
} from '#/api/fms/home';

import { computed, ref, watch } from 'vue';

import { DocAlert, Page } from '@vben/common-ui';

import { Card, Spin } from 'antdv-next';

import { getHome, getHomeMetricDetail } from '#/api/fms/home';
import { useFmsStore } from '#/views/fms/store/fms';

import FmsHomeMetricCards from './modules/metric-cards.vue';
import FmsHomeMetricCharts from './modules/metric-charts.vue';
import FmsHomeShortcuts from './modules/shortcuts.vue';

defineOptions({ name: 'FmsHome' });

const fmsStore = useFmsStore();

const accountSetId = computed(() => fmsStore.getAccountSetId);
const loading = ref(false);
const metricLoading = ref(false);
const home = ref<FmsHomeRespVO>();
const metricDetail = ref<FmsHomeMetricDetailRespVO>();
const selectedMetricKey = ref<string>();

/** 初始化首页 */
async function init() {
  home.value = undefined;
  metricLoading.value = false;
  selectedMetricKey.value = undefined;
  metricDetail.value = undefined;
  const currentAccountSetId = accountSetId.value;
  if (!currentAccountSetId) {
    loading.value = false;
    return;
  }
  await getHomeData(currentAccountSetId);
}

/** 加载首页数据 */
async function getHomeData(currentAccountSetId: number) {
  loading.value = true;
  try {
    const result = await getHome(currentAccountSetId);
    if (accountSetId.value !== currentAccountSetId) {
      return;
    }
    home.value = result;
    const firstMetric = result.metrics[0];
    if (firstMetric) {
      await selectMetric(firstMetric);
    }
  } finally {
    if (accountSetId.value === currentAccountSetId) {
      loading.value = false;
    }
  }
}

/** 选择财务指标 */
async function selectMetric(metric: FmsHomeMetricRespVO) {
  const currentAccountSetId = accountSetId.value;
  if (!currentAccountSetId) {
    return;
  }
  selectedMetricKey.value = metric.key;
  metricDetail.value = undefined;
  metricLoading.value = true;
  // 连续点选指标或切换账套时，旧指标的响应不再写入
  const isCurrent = () =>
    accountSetId.value === currentAccountSetId &&
    selectedMetricKey.value === metric.key;
  try {
    const result = await getHomeMetricDetail(currentAccountSetId, metric.key);
    if (isCurrent()) {
      metricDetail.value = result;
    }
  } finally {
    if (isCurrent()) {
      metricLoading.value = false;
    }
  }
}

watch(accountSetId, init, { immediate: true });
</script>

<template>
  <Page>
    <template #doc>
      <DocAlert
        title="FMS 手册（功能开启）"
        url="https://doc.iocoder.cn/fms/build/"
      />
    </template>
    <div class="flex flex-col gap-4">
      <FmsHomeShortcuts />
      <Card>
        <Spin :spinning="loading">
          <FmsHomeMetricCards
            :home="home"
            :selected-metric-key="selectedMetricKey"
            @select="selectMetric"
          />
          <FmsHomeMetricCharts
            class="mt-7"
            :home="home"
            :metric-detail="metricDetail"
            :selected-metric-key="selectedMetricKey"
            :loading="metricLoading"
          />
        </Spin>
      </Card>
    </div>
  </Page>
</template>

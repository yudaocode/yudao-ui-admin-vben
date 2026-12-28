<!-- 数据看板页 -->
<script lang="ts" setup>
import type { ImStatisticsManagerOverviewRespVO } from '#/api/im/manager/statistics';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { getStatisticsOverview } from '#/api/im/manager/statistics';

import DistributionChart from './modules/distribution-chart.vue';
import OverviewCards from './modules/overview-cards.vue';
import TrendChart from './modules/trend-chart.vue';

defineOptions({ name: 'ImManagerStatistics' });

const overview = ref<Partial<ImStatisticsManagerOverviewRespVO>>({});
const loading = ref(false);

/** 加载概览数据 */
async function loadOverview() {
  loading.value = true;
  try {
    overview.value = await getStatisticsOverview();
  } finally {
    loading.value = false;
  }
}

/** 初始化 */
onMounted(loadOverview);
</script>

<template>
  <Page auto-content-height>
    <div class="space-y-4">
      <OverviewCards :overview="overview" :loading="loading" />

      <div class="grid grid-cols-2 gap-4 max-xl:grid-cols-1">
        <TrendChart type="message" />
        <TrendChart type="user" />
      </div>

      <div
        class="grid grid-cols-3 gap-4 max-2xl:grid-cols-2 max-xl:grid-cols-1"
      >
        <DistributionChart type="messageType" />
        <DistributionChart type="groupSize" />
        <DistributionChart type="topSenders" />
      </div>
    </div>
  </Page>
</template>

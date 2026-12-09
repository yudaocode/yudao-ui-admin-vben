<!-- ERP 首页 -->
<script lang="ts" setup>
import type { ErpPurchaseSummaryRespVO } from '#/api/erp/statistics/purchase';
import type { ErpSaleSummaryRespVO } from '#/api/erp/statistics/sale';

import { onMounted, ref } from 'vue';

import { DocAlert, Page } from '@vben/common-ui';

import { Col, Row, Spin } from 'ant-design-vue';

import { getPurchaseSummary } from '#/api/erp/statistics/purchase';
import { getSaleSummary } from '#/api/erp/statistics/sale';

import SummaryCard from './modules/summary-card.vue';
import TimeSummaryChart from './modules/time-summary-chart.vue';

defineOptions({ name: 'ErpHome' });

const loading = ref(false);
const saleSummary = ref<ErpSaleSummaryRespVO>();
const purchaseSummary = ref<ErpPurchaseSummaryRespVO>();

/** 初始化 */
onMounted(async () => {
  loading.value = true;
  try {
    [saleSummary.value, purchaseSummary.value] = await Promise.all([
      getSaleSummary(),
      getPurchaseSummary(),
    ]);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Page>
    <template #doc>
      <DocAlert
        title="ERP 手册（功能开启）"
        url="https://doc.iocoder.cn/erp/build/"
      />
    </template>

    <Spin :spinning="loading">
      <div class="flex flex-col gap-4">
        <!-- 销售/采购的全局统计 -->
        <SummaryCard
          :sale-summary="saleSummary"
          :purchase-summary="purchaseSummary"
        />

        <!-- 销售/采购的时段统计 -->
        <Row :gutter="16">
          <Col :md="12" :sm="12" :xs="24">
            <TimeSummaryChart title="销售统计" type="sale" />
          </Col>
          <Col :md="12" :sm="12" :xs="24">
            <TimeSummaryChart title="采购统计" type="purchase" />
          </Col>
        </Row>
      </div>
    </Spin>
  </Page>
</template>

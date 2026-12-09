<!-- 退款订单列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PayRefundPageItemRespVO } from '#/api/pay/refund';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { exportRefund, getRefundPage } from '#/api/pay/refund';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Detail from './modules/detail.vue';

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: Detail,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 查看退款订单详情 */
function handleDetail(row: PayRefundPageItemRespVO) {
  detailModalApi.setData({ id: row.id }).open();
}

/** 导出退款订单 */
async function handleExport() {
  const data = await exportRefund(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '退款订单.xls', source: data });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    cellConfig: {
      height: 80,
    },
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getRefundPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<PayRefundPageItemRespVO>,
});
</script>
<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="支付宝、微信退款接入"
        url="https://doc.iocoder.cn/pay/refund-demo/"
      />
    </template>
    <DetailModal @success="handleRefresh" />
    <Grid table-title="支付退款列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.export', ['退款订单']),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['pay:refund:export'],
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['pay:refund:query'],
              onClick: handleDetail.bind(null, row),
            },
          ]"
        />
      </template>
      <template #no="{ row }">
        <div class="flex flex-col gap-1 text-left">
          <p class="text-sm">
            <ElTag size="small" type="primary"> 商户</ElTag>
            {{ row.merchantRefundId }}
          </p>
          <p class="text-sm" v-if="row.no">
            <ElTag size="small" type="warning">退款</ElTag>
            {{ row.no }}
          </p>
          <p class="text-sm" v-if="row.channelRefundNo">
            <ElTag size="small" type="success">渠道</ElTag>
            {{ row.channelRefundNo }}
          </p>
        </div>
      </template>
      <template #orderNo="{ row }">
        <div class="flex flex-col gap-1 text-left">
          <p><ElTag>商户</ElTag> {{ row.merchantOrderId }}</p>
          <p v-if="row.channelOrderNo">
            <ElTag type="success">渠道</ElTag> {{ row.channelOrderNo }}
          </p>
        </div>
      </template>
    </Grid>
  </Page>
</template>

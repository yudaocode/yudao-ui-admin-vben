<!-- 采购入库单详情页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmItemReceiptRespVO } from '#/api/mes/wm/item-receipt';
import type { MesWmItemReceiptLineRespVO } from '#/api/mes/wm/item-receipt/line';

import { nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { formatDateTime } from '@vben/utils';

import { ElDescriptions, ElDescriptionsItem, ElMessage } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getItemReceipt } from '#/api/mes/wm/item-receipt';
import { getItemReceiptLinePage } from '#/api/mes/wm/item-receipt/line';

/** 后端入库单头无仓库/库区/库位名称，沿用原页面展示（为空时留白） */
type ItemReceiptDetail = MesWmItemReceiptRespVO & {
  areaName?: string;
  locationName?: string;
  warehouseName?: string;
};

const loading = ref(false);
const receiptId = ref<number>(); // 当前采购入库单编号
const receipt = ref<ItemReceiptDetail>(); // 当前采购入库单详情

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: [
      {
        field: 'itemCode',
        title: '物料编码',
        width: 140,
      },
      {
        field: 'itemName',
        title: '物料名称',
        minWidth: 150,
      },
      {
        field: 'specification',
        title: '规格型号',
        minWidth: 140,
      },
      {
        field: 'unitMeasureName',
        title: '单位',
        width: 100,
      },
      {
        field: 'receivedQuantity',
        title: '入库数量',
        width: 120,
      },
      {
        field: 'batchCode',
        title: '批次号',
        minWidth: 140,
      },
    ],
    height: 280,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          if (!receiptId.value) {
            return {
              list: [],
              total: 0,
            };
          }
          return await getItemReceiptLinePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            receiptId: receiptId.value,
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
    },
  } as VxeTableGridOptions<MesWmItemReceiptLineRespVO>,
});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      receiptId.value = undefined;
      receipt.value = undefined;
      return;
    }
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    receiptId.value = data.id;
    loading.value = true;
    modalApi.lock();
    try {
      const detail = await getItemReceipt(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      receipt.value = detail;
      await nextTick();
      await gridApi.query();
    } finally {
      loading.value = false;
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    title="采购入库单详情"
    class="w-[900px]"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <div v-loading="loading">
      <ElDescriptions border size="small" :column="3">
        <ElDescriptionsItem label="入库单编号">
          {{ receipt?.code }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="入库单名称">
          {{ receipt?.name }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="入库日期">
          {{ formatDateTime(receipt?.receiptDate) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="到货通知单">
          {{ receipt?.noticeCode }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="供应商">
          {{ receipt?.vendorName }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="采购订单号">
          {{ receipt?.purchaseOrderCode }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="仓库">
          {{ receipt?.warehouseName }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="库区">
          {{ receipt?.locationName }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="库位">
          {{ receipt?.areaName }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="备注" :span="3">
          {{ receipt?.remark }}
        </ElDescriptionsItem>
      </ElDescriptions>
      <div class="mt-4">
        <Grid table-title="入库物料" />
      </div>
    </div>
  </Modal>
</template>

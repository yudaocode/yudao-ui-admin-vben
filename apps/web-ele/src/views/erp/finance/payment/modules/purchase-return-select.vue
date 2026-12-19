<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ErpPurchaseReturnRespVO } from '#/api/erp/purchase/return';

import { nextTick, ref } from 'vue';

import { ElButton, ElDialog, ElMessage } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getPurchaseReturnPage } from '#/api/erp/purchase/return';

import {
  usePurchaseReturnGridColumns,
  usePurchaseReturnGridFormSchema,
} from '../data';

const emit = defineEmits<{
  success: [rows: ErpPurchaseReturnRespVO[]];
}>();

const supplierId = ref<number>();
const open = ref<boolean>(false);
const selectedRows = ref<ErpPurchaseReturnRespVO[]>([]);

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: usePurchaseReturnGridFormSchema(),
  },
  gridOptions: {
    columns: usePurchaseReturnGridColumns(),
    height: 520,
    keepSource: true,
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async ({ page }, formValues) => {
          return await getPurchaseReturnPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            supplierId: supplierId.value,
            refundEnable: true, // 只查询可退款的
            ...formValues,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    checkboxConfig: {
      highlight: true,
      range: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<ErpPurchaseReturnRespVO>,
  gridEvents: {
    checkboxChange: ({ records }: { records: ErpPurchaseReturnRespVO[] }) => {
      selectedRows.value = records;
    },
    checkboxAll: ({ records }: { records: ErpPurchaseReturnRespVO[] }) => {
      selectedRows.value = records;
    },
  },
});

/** 打开弹窗 */
async function openModal(id: number) {
  // 重置数据
  supplierId.value = id;
  open.value = true;
  selectedRows.value = [];
  // 查询列表
  await nextTick();
  await gridApi.formApi.reset();
  await gridApi.formApi.setValues({ supplierId: id });
  await nextTick();
  await gridApi.formApi.submit();
}

/** 确认选择采购退货单 */
function handleOk() {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请选择要添加的采购退货单');
    return;
  }
  emit('success', selectedRows.value);
  open.value = false;
}

/** 供父组件打开选择器 */
defineExpose({ open: openModal });
</script>

<template>
  <ElDialog
    v-model="open"
    title="选择采购退货单"
    width="80%"
    @click.stop
    @confirm="handleOk"
    :append-to-body="true"
  >
    <Grid table-title="采购退货单列表(仅展示需退款的单据)" />
    <template #footer>
      <ElButton @click.stop="open = false">取消</ElButton>
      <ElButton type="primary" @click.stop="handleOk">确定</ElButton>
    </template>
  </ElDialog>
</template>

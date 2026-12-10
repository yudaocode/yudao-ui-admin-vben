<script lang="ts" setup>
import type { FormType } from '../data';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesProWorkOrderRespVO } from '#/api/mes/pro/work-order';
import type { MesProWorkOrderBomRespVO } from '#/api/mes/pro/work-order/bom';

import { computed } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  MesProWorkOrderStatusEnum,
  MesProWorkOrderTypeEnum,
} from '@vben/constants';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteWorkOrderBom,
  getWorkOrderBomPage,
} from '#/api/mes/pro/work-order/bom';
import { $t } from '#/locales';

import { useBomGridColumns } from '../data';
import BomForm from './bom-form.vue';

const props = defineProps<{
  formType: FormType;
  workOrder: MesProWorkOrderRespVO;
  workOrderId: number;
}>();

const emit = defineEmits<{
  generateWorkOrder: [row: MesProWorkOrderBomRespVO];
}>();

const isEditable = computed(
  () =>
    ['create', 'update'].includes(props.formType) &&
    props.workOrder.status === MesProWorkOrderStatusEnum.PREPARE,
); // 编辑态草稿可增删改 BOM
const isConfirmed = computed(
  () => props.workOrder.status === MesProWorkOrderStatusEnum.CONFIRMED,
); // 已确认态可生成子工单

const [BomFormModal, bomFormModalApi] = useVbenModal({
  connectedComponent: BomForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 添加 BOM 物料 */
function handleCreate() {
  bomFormModalApi
    .setData({
      productId: props.workOrder.productId,
      workOrderId: props.workOrderId,
    })
    .open();
}

/** 编辑 BOM 物料 */
function handleEdit(row: MesProWorkOrderBomRespVO) {
  bomFormModalApi
    .setData({
      id: row.id,
      productId: props.workOrder.productId,
      workOrderId: props.workOrderId,
    })
    .open();
}

/** 删除 BOM 物料 */
async function handleDelete(row: MesProWorkOrderBomRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.itemName]),
  });
  try {
    // 发起删除
    await deleteWorkOrderBom(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.itemName]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 从 BOM 行生成子工单（通知父组件） */
function handleGenerateWorkOrder(row: MesProWorkOrderBomRespVO) {
  emit('generateWorkOrder', row);
}

/** 是否展示生成子工单按钮：已确认 + 自制 + 产品类型 BOM 行 */
function showGenerate(row: MesProWorkOrderBomRespVO) {
  return (
    isConfirmed.value &&
    props.workOrder.type === MesProWorkOrderTypeEnum.SELF &&
    row.itemOrProduct === 'PRODUCT'
  );
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useBomGridColumns(isEditable.value, isConfirmed.value),
    height: 400,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          if (!props.workOrderId) {
            return { list: [], total: 0 };
          }
          return await getWorkOrderBomPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            workOrderId: props.workOrderId,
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
  } as VxeTableGridOptions<MesProWorkOrderBomRespVO>,
});
</script>

<template>
  <div>
    <BomFormModal @success="handleRefresh" />
    <Grid table-title="工单 BOM">
      <template v-if="isEditable" #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '添加物料',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              ifShow: isEditable,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              ifShow: isEditable,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.itemName]),
                confirm: handleDelete.bind(null, row),
              },
            },
            {
              label: '生成工单',
              type: 'primary',
              link: true,
              ifShow: showGenerate(row),
              onClick: handleGenerateWorkOrder.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>

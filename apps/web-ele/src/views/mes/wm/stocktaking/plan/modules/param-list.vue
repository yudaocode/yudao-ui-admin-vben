<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmStockTakingPlanParamRespVO } from '#/api/mes/wm/stocktaking/plan/param';

import { useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteStockTakingPlanParam,
  getStockTakingPlanParamPage,
} from '#/api/mes/wm/stocktaking/plan/param';
import { $t } from '#/locales';

import { useParamGridColumns } from '../data';
import ParamForm from './param-form.vue';

const props = defineProps<{
  disabled: boolean; // 是否只读（详情态）
  planId: number; // 所属方案编号
}>();

const [ParamFormModal, paramFormModalApi] = useVbenModal({
  connectedComponent: ParamForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 添加条件 */
function handleCreate() {
  paramFormModalApi.setData({ planId: props.planId }).open();
}

/** 编辑条件 */
function handleEdit(row: MesWmStockTakingPlanParamRespVO) {
  paramFormModalApi.setData({ id: row.id, planId: props.planId }).open();
}

/** 删除条件 */
async function handleDelete(row: MesWmStockTakingPlanParamRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.valueName]),
  });
  try {
    // 发起删除
    await deleteStockTakingPlanParam(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.valueName]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useParamGridColumns(!props.disabled),
    height: 320,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          if (!props.planId) {
            return { list: [], total: 0 };
          }
          return await getStockTakingPlanParamPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            planId: props.planId,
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
  } as VxeTableGridOptions<MesWmStockTakingPlanParamRespVO>,
});
</script>

<template>
  <div>
    <ParamFormModal @success="handleRefresh" />
    <Grid table-title="盘点参数">
      <template v-if="!disabled" #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '添加条件',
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
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.valueName]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>

<!-- 盘点方案列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmStockTakingPlanRespVO } from '#/api/mes/wm/stocktaking/plan';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElButton, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteStockTakingPlan,
  exportStockTakingPlan,
  getStockTakingPlanPage,
  updateStockTakingPlanStatus,
} from '#/api/mes/wm/stocktaking/plan';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增盘点方案 */
function handleCreate() {
  formModalApi.setData({ formType: 'create' }).open();
}

/** 查看盘点方案 */
function handleDetail(row: MesWmStockTakingPlanRespVO) {
  formModalApi.setData({ formType: 'detail', id: row.id }).open();
}

/** 编辑盘点方案 */
function handleEdit(row: MesWmStockTakingPlanRespVO) {
  formModalApi.setData({ formType: 'update', id: row.id }).open();
}

/** 更新盘点方案状态 */
async function handleStatusChange(
  newStatus: number,
  row: MesWmStockTakingPlanRespVO,
): Promise<boolean | undefined> {
  try {
    await confirm(
      `确认要${newStatus === CommonStatusEnum.ENABLE ? '启用' : '停用'}"${row.name}"盘点方案吗？`,
    );
  } catch {
    return false;
  }
  await updateStockTakingPlanStatus(row.id, newStatus);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  return true;
}

/** 删除盘点方案 */
async function handleDelete(row: MesWmStockTakingPlanRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteStockTakingPlan(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出盘点方案 */
async function handleExport() {
  // 发起导出
  const data = await exportStockTakingPlan(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '盘点方案.xls', source: data });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(handleStatusChange),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getStockTakingPlanPage({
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
  } as VxeTableGridOptions<MesWmStockTakingPlanRespVO>,
});

const StatusEnum = CommonStatusEnum;
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【仓库】库存盘点"
        url="https://doc.iocoder.cn/mes/wm/stocktaking/"
      />
    </template>

    <Grid table-title="盘点方案列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['盘点方案']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mes:wm-stock-taking-plan:create'],
              onClick: handleCreate,
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['mes:wm-stock-taking-plan:export'],
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #code="{ row }">
        <ElButton link type="primary" @click="handleDetail(row)">
          {{ row.code }}
        </ElButton>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['mes:wm-stock-taking-plan:update'],
              disabled: row.status !== StatusEnum.DISABLE,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mes:wm-stock-taking-plan:delete'],
              disabled: row.status !== StatusEnum.DISABLE,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
  </Page>
</template>

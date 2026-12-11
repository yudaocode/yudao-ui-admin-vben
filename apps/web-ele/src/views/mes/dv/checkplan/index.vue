<!-- 点检保养方案列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesDvCheckPlanRespVO } from '#/api/mes/dv/check-plan';
import type { ActionItem } from '#/components/table-action/typing';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { MesDvCheckPlanStatusEnum } from '@vben/constants';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElButton, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteCheckPlan,
  disableCheckPlan,
  enableCheckPlan,
  exportCheckPlan,
  getCheckPlanPage,
} from '#/api/mes/dv/check-plan';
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

/** 新增点检保养方案 */
function handleCreate() {
  formModalApi.setData({ formType: 'create' }).open();
}

/** 查看点检保养方案详情 */
function handleDetail(row: MesDvCheckPlanRespVO) {
  formModalApi.setData({ id: row.id, formType: 'detail' }).open();
}

/** 编辑点检保养方案 */
function handleEdit(row: MesDvCheckPlanRespVO) {
  formModalApi.setData({ id: row.id, formType: 'update' }).open();
}

/** 删除点检保养方案 */
async function handleDelete(row: MesDvCheckPlanRespVO) {
  const hideLoading = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteCheckPlan(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading.close();
  }
}

/** 导出点检保养方案 */
async function handleExport() {
  // 发起导出
  const data = await exportCheckPlan(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '点检保养方案.xls', source: data });
}

/** 启用点检保养方案 */
async function handleEnable(row: MesDvCheckPlanRespVO) {
  await enableCheckPlan(row.id);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
}

/** 停用点检保养方案 */
async function handleDisable(row: MesDvCheckPlanRespVO) {
  await disableCheckPlan(row.id);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
}

/** 获取行操作按钮 */
function getTableActions(row: MesDvCheckPlanRespVO): ActionItem[] {
  const actions: ActionItem[] = [];
  if (row.status === MesDvCheckPlanStatusEnum.PREPARE) {
    actions.push(
      {
        label: $t('common.edit'),
        type: 'primary',
        link: true,
        icon: ACTION_ICON.EDIT,
        auth: ['mes:dv-check-plan:update'],
        onClick: handleEdit.bind(null, row),
      },
      {
        label: $t('common.delete'),
        type: 'danger',
        link: true,
        icon: ACTION_ICON.DELETE,
        auth: ['mes:dv-check-plan:delete'],
        popConfirm: {
          title: $t('ui.actionMessage.deleteConfirm', [row.name]),
          confirm: handleDelete.bind(null, row),
        },
      },
    );
  }
  actions.push(
    row.status === MesDvCheckPlanStatusEnum.PREPARE
      ? {
          label: '启用',
          type: 'warning',
          link: true,
          auth: ['mes:dv-check-plan:update'],
          popConfirm: {
            title: `确认启用"${row.name}"点检保养方案？启用后将不可修改或删除。`,
            confirm: handleEnable.bind(null, row),
          },
        }
      : {
          label: '停用',
          type: 'warning',
          link: true,
          auth: ['mes:dv-check-plan:update'],
          popConfirm: {
            title: `确认停用"${row.name}"点检保养方案？`,
            confirm: handleDisable.bind(null, row),
          },
        },
  );
  return actions;
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          await getCheckPlanPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          }),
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
  } as VxeTableGridOptions<MesDvCheckPlanRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【设备】点检保养项目、点检保养方案"
        url="https://doc.iocoder.cn/mes/dv/check-plan/"
      />
    </template>

    <Grid table-title="点检保养方案列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['点检保养方案']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mes:dv-check-plan:create'],
              onClick: handleCreate,
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['mes:dv-check-plan:export'],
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
        <TableAction :actions="getTableActions(row)" />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
  </Page>
</template>

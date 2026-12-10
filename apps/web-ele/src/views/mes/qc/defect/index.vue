<!-- 缺陷类型列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesQcDefectRespVO } from '#/api/mes/qc/defect';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteDefect, exportDefect, getDefectPage } from '#/api/mes/qc/defect';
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

/** 新增或编辑缺陷类型 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除缺陷类型 */
async function handleDelete(row: MesQcDefectRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteDefect(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出缺陷类型 */
async function handleExport() {
  // 发起导出
  const data = await exportDefect(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '缺陷类型.xls', source: data });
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
        query: async ({ page }, formValues) => {
          return await getDefectPage({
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
  } as VxeTableGridOptions<MesQcDefectRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【质量】检测项设置、常见缺陷"
        url="https://doc.iocoder.cn/mes/qc/base/"
      />
    </template>

    <Grid table-title="缺陷类型列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['缺陷类型']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mes:qc-defect:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['mes:qc-defect:export'],
              onClick: handleExport,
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
              auth: ['mes:qc-defect:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mes:qc-defect:delete'],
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

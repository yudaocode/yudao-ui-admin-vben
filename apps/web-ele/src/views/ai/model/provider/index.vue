<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiModelProviderApi } from '#/api/ai/model/provider';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteModelProvider,
  getModelProviderPage,
} from '#/api/ai/model/provider';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';
import ImportForm from './modules/import-form.vue';
import TestForm from './modules/test.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [TestModal, testModalApi] = useVbenModal({
  connectedComponent: TestForm,
  destroyOnClose: true,
});

const [ImportModal, importModalApi] = useVbenModal({
  connectedComponent: ImportForm,
  destroyOnClose: true,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 创建模型供应商 */
function handleCreate() {
  formModalApi.setData(null).open();
}

/** 编辑模型供应商 */
function handleEdit(row: AiModelProviderApi.Provider) {
  formModalApi.setData(row).open();
}

/** 连通测试 */
function handleTest(row: AiModelProviderApi.Provider) {
  testModalApi.setData({ id: row.id, name: row.name }).open();
}

/** 导入远程模型 */
function handleImport(row: AiModelProviderApi.Provider) {
  importModalApi.setData({ id: row.id }).open();
}

/** 删除模型供应商 */
async function handleDelete(row: AiModelProviderApi.Provider) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    await deleteModelProvider(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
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
          return await getModelProviderPage({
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
  } as VxeTableGridOptions<AiModelProviderApi.Provider>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
    </template>
    <FormModal @success="handleRefresh" />
    <TestModal />
    <ImportModal />
    <Grid table-title="模型供应商列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['模型供应商']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai:model-provider:create'],
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '导入模型',
              type: 'primary',
              link: true,
              auth: ['ai:model:create'],
              onClick: handleImport.bind(null, row),
            },
            {
              label: '连通测试',
              type: 'primary',
              link: true,
              auth: ['ai:model-provider:update'],
              onClick: handleTest.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['ai:model-provider:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai:model-provider:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>

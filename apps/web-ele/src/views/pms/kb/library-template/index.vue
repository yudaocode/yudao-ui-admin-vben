<!-- 知识库模板列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PmsKnowledgeLibraryTemplateRespVO } from '#/api/pms/kb/library/template';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteKnowledgeLibraryTemplate,
  getKnowledgeLibraryTemplatePage,
} from '#/api/pms/kb/library/template';

import { useGridColumns, useGridFormSchema } from './data';
import KnowledgeLibraryTemplateForm from './modules/form.vue';

defineOptions({ name: 'PmsKnowledgeLibraryTemplate' });

const [
  KnowledgeLibraryTemplateFormModal,
  knowledgeLibraryTemplateFormModalApi,
] = useVbenModal({
  connectedComponent: KnowledgeLibraryTemplateForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑知识库模板 */
function handleForm(formType: 'create' | 'update', id?: number) {
  knowledgeLibraryTemplateFormModalApi.setData({ formType, id }).open();
}

/** 删除知识库模板 */
async function handleDelete(id: number) {
  // 发起删除
  await deleteKnowledgeLibraryTemplate(id);
  ElMessage.success('删除成功');
  // 刷新列表
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
    submitOnEnter: true,
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getKnowledgeLibraryTemplatePage({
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
  } as VxeTableGridOptions<PmsKnowledgeLibraryTemplateRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【PMS】知识库管理"
        url="https://doc.iocoder.cn/pms/kb/library/"
      />
    </template>
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['pms:kb:library-template:create'],
              onClick: () => handleForm('create'),
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['pms:kb:library-template:update'],
              onClick: () => handleForm('update', row.id),
            },
            {
              label: '删除',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['pms:kb:library-template:delete'],
              popConfirm: {
                title: `确认删除知识库模板“${row.name}”吗？`,
                confirm: () => handleDelete(row.id!),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <KnowledgeLibraryTemplateFormModal @success="handleRefresh" />
  </Page>
</template>

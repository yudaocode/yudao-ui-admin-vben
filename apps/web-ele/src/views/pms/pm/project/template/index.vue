<!-- 项目模板列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PmsProjectTemplateRespVO } from '#/api/pms/pm/project/template';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';

import { ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteProjectTemplate,
  getProjectTemplatePage,
} from '#/api/pms/pm/project/template';

import { useGridColumns, useGridFormSchema } from './data';
import ProjectTemplateForm from './modules/form.vue';

defineOptions({ name: 'PmsProjectTemplate' });

const [ProjectTemplateFormModal, projectTemplateFormModalApi] = useVbenModal({
  connectedComponent: ProjectTemplateForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑项目模板 */
function handleForm(formType: 'create' | 'update', id?: number) {
  projectTemplateFormModalApi.setData({ formType, id }).open();
}

/** 删除项目模板 */
async function handleDelete(id: number) {
  await deleteProjectTemplate(id);
  ElMessage.success('删除成功');
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getProjectTemplatePage({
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
  } as VxeTableGridOptions<PmsProjectTemplateRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【PMS】项目模板"
        url="https://doc.iocoder.cn/pms/pm/project/"
      />
    </template>

    <!-- 模板列表 -->
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['pms:pm:project-template:create'],
              onClick: () => handleForm('create'),
            },
          ]"
        />
      </template>
      <template #itemTypes="{ row }">
        <ElTag
          v-for="type in row.itemTypes"
          :key="type"
          class="mr-1"
          effect="plain"
        >
          {{ getDictLabel(DICT_TYPE.PMS_WORK_ITEM_TYPE, type) || '-' }}
        </ElTag>
      </template>
      <template #statusCount="{ row }">
        {{ row.statuses.length }}
      </template>
      <template #boardCount="{ row }">
        {{ row.boards.length }}
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['pms:pm:project-template:update'],
              onClick: () => handleForm('update', row.id),
            },
            {
              label: '删除',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['pms:pm:project-template:delete'],
              popConfirm: {
                title: '是否确认删除该项目模板？',
                confirm: handleDelete.bind(null, row.id!),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <ProjectTemplateFormModal @success="handleRefresh" />
  </Page>
</template>

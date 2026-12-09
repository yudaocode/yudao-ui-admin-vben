<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { Demo03StudentErpRespVO } from '#/api/infra/demo/demo03/erp';

import { ref } from 'vue';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { downloadFileFromBlobPart, isEmpty } from '@vben/utils';

import { message, Tabs } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteDemo03Student,
  deleteDemo03StudentList,
  exportDemo03Student,
  getDemo03StudentPage,
} from '#/api/infra/demo/demo03/erp';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Demo03CourseList from './modules/demo03-course-list.vue';
import Demo03GradeList from './modules/demo03-grade-list.vue';
import Form from './modules/form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});
const checkedIds = ref<number[]>([]);
const subTabsName = ref('demo03Course');
const selectedStudentId = ref<number>(); // 选中的学生编号，驱动子表

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 导出学生 */
async function handleExport() {
  const data = await exportDemo03Student(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '学生.xls', source: data });
}

/** 新增或编辑学生 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除学生 */
async function handleDelete(row: Demo03StudentErpRespVO) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.id]),
    duration: 0,
  });
  try {
    // 发起删除
    await deleteDemo03Student(row.id);
    // 删除的是选中的学生时，清空子表关联
    if (selectedStudentId.value === row.id) {
      selectedStudentId.value = undefined;
    }
    message.success($t('ui.actionMessage.deleteSuccess', [row.id]));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 批量删除学生 */
async function handleDeleteBatch() {
  await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deletingBatch'),
    duration: 0,
  });
  try {
    // 发起批量删除
    await deleteDemo03StudentList(checkedIds.value);
    // 删除的学生包含选中的学生时，清空子表关联
    if (
      selectedStudentId.value &&
      checkedIds.value.includes(selectedStudentId.value)
    ) {
      selectedStudentId.value = undefined;
    }
    checkedIds.value = [];
    message.success($t('ui.actionMessage.deleteSuccess'));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 记录勾选的学生编号 */
function handleRowCheckboxChange({
  records,
}: {
  records: Demo03StudentErpRespVO[];
}) {
  checkedIds.value = records.map((item) => item.id);
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: '600px',
    pagerConfig: {
      enabled: true,
    },
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getDemo03StudentPage({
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
      isCurrent: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<Demo03StudentErpRespVO>,
  gridEvents: {
    cellClick: ({ row }: { row: Demo03StudentErpRespVO }) => {
      selectedStudentId.value = row.id;
    },
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});
</script>

<template>
  <Page auto-content-height>
    <div>
      <Grid table-title="学生列表">
        <template #toolbar-tools>
          <TableAction
            :actions="[
              {
                label: $t('ui.actionTitle.create', ['学生']),
                type: 'primary',
                icon: ACTION_ICON.ADD,
                auth: ['infra:demo03-student:create'],
                onClick: () => handleForm(),
              },
              {
                label: $t('ui.actionTitle.export'),
                type: 'primary',
                icon: ACTION_ICON.DOWNLOAD,
                auth: ['infra:demo03-student:export'],
                onClick: handleExport,
              },
              {
                label: $t('ui.actionTitle.deleteBatch'),
                type: 'primary',
                danger: true,
                icon: ACTION_ICON.DELETE,
                disabled: isEmpty(checkedIds),
                auth: ['infra:demo03-student:delete'],
                onClick: handleDeleteBatch,
              },
            ]"
          />
        </template>
        <template #actions="{ row }">
          <TableAction
            :actions="[
              {
                label: $t('common.edit'),
                type: 'link',
                icon: ACTION_ICON.EDIT,
                auth: ['infra:demo03-student:update'],
                onClick: () => handleForm(row.id),
              },
              {
                label: $t('common.delete'),
                type: 'link',
                danger: true,
                icon: ACTION_ICON.DELETE,
                auth: ['infra:demo03-student:delete'],
                popConfirm: {
                  title: $t('ui.actionMessage.deleteConfirm', [row.id]),
                  confirm: handleDelete.bind(null, row),
                },
              },
            ]"
          />
        </template>
      </Grid>

      <!-- 子表的列表 -->
      <Tabs v-model:active-key="subTabsName" class="mt-2">
        <Tabs.TabPane key="demo03Course" tab="学生课程" force-render>
          <Demo03CourseList :student-id="selectedStudentId" />
        </Tabs.TabPane>
        <Tabs.TabPane key="demo03Grade" tab="学生班级" force-render>
          <Demo03GradeList :student-id="selectedStudentId" />
        </Tabs.TabPane>
      </Tabs>
    </div>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
  </Page>
</template>

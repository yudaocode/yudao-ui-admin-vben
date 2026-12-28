<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { Demo03Course } from '#/api/infra/demo/demo03/erp';

import { ref, watch } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { isEmpty } from '@vben/utils';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteDemo03Course,
  deleteDemo03CourseList,
  getDemo03CoursePage,
} from '#/api/infra/demo/demo03/erp';
import { $t } from '#/locales';

import { useDemo03CourseGridColumns } from '../data';
import Demo03CourseForm from './demo03-course-form.vue';

const props = defineProps<{
  studentId?: number; // 学生编号（主表的关联字段）
}>();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Demo03CourseForm,
  destroyOnClose: true,
});

const checkedIds = ref<number[]>([]);

/** 刷新子表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑学生课程 */
function handleForm(id?: number) {
  if (!props.studentId) {
    ElMessage.warning('请先选择一个学生!');
    return;
  }
  formModalApi.setData({ id, studentId: props.studentId }).open();
}

/** 删除学生课程 */
async function handleDelete(row: Demo03Course) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.id]),
  });
  try {
    // 发起删除
    await deleteDemo03Course(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.id]));
    // 刷新子表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 批量删除学生课程 */
async function handleDeleteBatch() {
  try {
    await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deletingBatch'),
  });
  try {
    // 发起批量删除
    await deleteDemo03CourseList(checkedIds.value);
    checkedIds.value = [];
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    // 刷新子表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 记录勾选的学生课程编号 */
function handleRowCheckboxChange({ records }: { records: Demo03Course[] }) {
  checkedIds.value = records.map((item) => item.id!);
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useDemo03CourseGridColumns(),
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          if (!props.studentId) {
            return {
              list: [],
              total: 0,
            };
          }
          return await getDemo03CoursePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            studentId: props.studentId,
          });
        },
      },
    },
    pagerConfig: {
      enabled: true,
    },
    toolbarConfig: {
      refresh: true,
    },
    height: '600px',
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
  } as VxeTableGridOptions<Demo03Course>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});

watch(
  () => props.studentId,
  () => {
    checkedIds.value = [];
    gridApi.reload();
  },
);
</script>

<template>
  <Grid table-title="学生课程列表">
    <template #toolbar-tools>
      <TableAction
        :actions="[
          {
            label: $t('ui.actionTitle.create', ['学生课程']),
            type: 'primary',
            icon: ACTION_ICON.ADD,
            auth: ['infra:demo03-student:create'],
            onClick: () => handleForm(),
          },
          {
            label: $t('ui.actionTitle.deleteBatch'),
            type: 'danger',
            icon: ACTION_ICON.DELETE,
            auth: ['infra:demo03-student:delete'],
            disabled: isEmpty(checkedIds),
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
            type: 'primary',
            link: true,
            icon: ACTION_ICON.EDIT,
            auth: ['infra:demo03-student:update'],
            onClick: () => handleForm(row.id),
          },
          {
            label: $t('common.delete'),
            type: 'danger',
            link: true,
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

  <!-- 表单弹窗 -->
  <FormModal @success="handleRefresh" />
</template>

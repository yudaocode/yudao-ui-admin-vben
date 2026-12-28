<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PmsIterationRespVO } from '#/api/pms/pm/iteration';

import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';
import { PmsIterationStatus } from '@vben/constants';

import { Button, message, Progress } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  completeIteration,
  deleteIteration,
  getIterationPage,
} from '#/api/pms/pm/iteration';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from '../list/data';
import IterationForm from './iteration-form.vue';
import IterationStartForm from './iteration-start-form.vue';

defineOptions({ name: 'PmsIterationList' });

const props = defineProps<{
  editable: boolean;
  projectId: number;
}>();

const { push } = useRouter();

const [IterationFormModal, iterationFormModalApi] = useVbenModal({
  connectedComponent: IterationForm,
  destroyOnClose: true,
});
const [IterationStartFormModal, iterationStartFormModalApi] = useVbenModal({
  destroyOnClose: true,
  connectedComponent: IterationStartForm,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑迭代 */
function handleForm(id?: number) {
  iterationFormModalApi
    .setData({
      id,
      projectId: props.projectId,
    })
    .open();
}

/** 查看迭代详情 */
function handleDetail(iteration: PmsIterationRespVO) {
  push({
    name: 'PmsIterationDetail',
    params: {
      id: iteration.id,
    },
  });
}

/** 删除迭代 */
async function handleDelete(iteration: PmsIterationRespVO) {
  await deleteIteration(iteration.id!);
  message.success($t('ui.actionMessage.deleteSuccess', [iteration.name]));
  handleRefresh();
}

/** 完成迭代 */
async function handleComplete(iteration: PmsIterationRespVO) {
  await completeIteration(iteration.id!);
  message.success('迭代已完成');
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
    submitOnEnter: true,
  },
  gridOptions: {
    columns: useGridColumns(props.editable),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getIterationPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            projectId: props.projectId,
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
  } as VxeTableGridOptions<PmsIterationRespVO>,
  gridEvents: {
    cellClick: ({
      row,
      column,
    }: {
      column: { field?: string };
      row: PmsIterationRespVO;
    }) => {
      if (column.field !== 'actions') {
        handleDetail(row);
      }
    },
  },
});

defineExpose({ refresh: handleRefresh });
</script>

<template>
  <div class="h-full">
    <!-- 迭代列表 -->
    <Grid class="min-h-[400px] [&_.vxe-body--row]:cursor-pointer">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新建迭代',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['pms:pm:iteration:create'],
              ifShow: () => editable,
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #id="{ row }"> #{{ row.id }} </template>
      <template #name="{ row }">
        <Button type="link" @click.stop="handleDetail(row)">
          {{ row.name }}
        </Button>
      </template>
      <template #progress="{ row }">
        <Progress :percent="row.progress" />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['pms:pm:iteration:update'],
              onClick: () => handleForm(row.id),
            },
          ]"
          :drop-down-actions="[
            {
              label: '开始迭代',
              auth: ['pms:pm:iteration:update'],
              ifShow: row.status === PmsIterationStatus.PLANNED,
              onClick: () => iterationStartFormModalApi.setData(row).open(),
            },
            {
              label: '完成迭代',
              auth: ['pms:pm:iteration:update'],
              ifShow: row.status === PmsIterationStatus.ACTIVE,
              popConfirm: {
                title: `确认完成迭代“${row.name}”吗？`,
                confirm: () => handleComplete(row),
              },
            },
            {
              label: '删除',
              danger: true,
              auth: ['pms:pm:iteration:delete'],
              popConfirm: {
                title: `确认删除迭代“${row.name}”吗？`,
                confirm: () => handleDelete(row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <IterationFormModal @success="handleRefresh" />
    <IterationStartFormModal @success="handleRefresh" />
  </div>
</template>

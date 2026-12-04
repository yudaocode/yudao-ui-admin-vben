<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiWorkflowApi } from '#/api/ai1/workflow';

import { watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { DocAlert, Page, useVbenDrawer, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteWorkflow,
  getWorkflow,
  getWorkflowPage,
} from '#/api/ai1/workflow';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import { parseWorkflowGraph } from './graph/graph';
import WorkflowRunDrawer from './run/workflow-run-drawer.vue';
import WorkflowRunRecordList from './run/workflow-run-record-list.vue';

/** AI 工作流：列表、新建、修改、删除、运行、运行记录的唯一入口 */
defineOptions({ name: 'AiWorkflow' });

const route = useRoute();
const router = useRouter();

const [RunDrawer, runDrawerApi] = useVbenDrawer({
  connectedComponent: WorkflowRunDrawer,
});
const [RecordModal, recordModalApi] = useVbenModal({
  connectedComponent: WorkflowRunRecordList,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 由其它页面返回：从设计页保存返回时，刷新列表的名称、状态、运行按钮 */
watch(
  () => route.name,
  (name, oldName) => {
    if (name === 'AiWorkflow' && oldName && oldName !== name) {
      handleRefresh();
    }
  },
);

/** 新增：进入设计页 */
function handleCreate() {
  router.push({ name: 'AiWorkflowCreate' });
}

/** 修改：进入设计页；编号保持路由参数原样 */
function handleEdit(row: AiWorkflowApi.Workflow) {
  router.push({
    name: 'AiWorkflowUpdate',
    params: { id: String(row.id), type: 'update' },
  });
}

/** 删除 */
async function handleDelete(row: AiWorkflowApi.Workflow) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    await deleteWorkflow(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 运行已保存的工作流：读取保存的图，按开始节点参数填写后运行 */
async function handleRun(row: AiWorkflowApi.Workflow) {
  const workflow = await getWorkflow(row.id!);
  runDrawerApi
    .setData({
      mode: 'run',
      graph: parseWorkflowGraph(workflow.graph),
      workflowId: row.id!,
      workflowName: row.name,
    })
    .open();
}

/** 运行记录：查看工作流的历史运行 */
function handleRecords(row: AiWorkflowApi.Workflow) {
  recordModalApi
    .setData({ workflowId: row.id!, workflowName: row.name })
    .open();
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
          return await getWorkflowPage({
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
  } as VxeTableGridOptions<AiWorkflowApi.Workflow>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 工作流" url="https://doc.iocoder.cn/ai/workflow/" />
    </template>
    <RunDrawer />
    <RecordModal />
    <Grid table-title="AI 工作流列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['工作流']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai1:workflow:create'],
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '运行',
              type: 'primary',
              link: true,
              auth: ['ai1:workflow:test'],
              disabled: row.status !== CommonStatusEnum.ENABLE,
              onClick: handleRun.bind(null, row),
            },
            {
              label: '运行记录',
              type: 'primary',
              link: true,
              auth: ['ai1:workflow:query'],
              onClick: handleRecords.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['ai1:workflow:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:workflow:delete'],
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

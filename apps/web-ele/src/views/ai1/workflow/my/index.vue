<!-- 我的工作流列表页：新建、设计、运行、版本、复制、公开、删除；公开的工作流在独立的「工作流广场」浏览 -->
<script lang="ts" setup>
import type { WorkflowRunDrawerData } from '../run/types';
import type { WorkflowVersionListData } from '../version/types';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiWorkflowRespVO } from '#/api/ai1/workflow';

import { onActivated } from 'vue';
import { useRouter } from 'vue-router';

import {
  confirm,
  DocAlert,
  Page,
  useVbenDrawer,
  useVbenModal,
} from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { ElLoading, ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteWorkflow,
  getWorkflowMyPage,
  getWorkflowVersionGraph,
  updateWorkflowPublicStatus,
} from '#/api/ai1/workflow';
import { $t } from '#/locales';
import { parseWorkflowGraph } from '#/views/ai1/workflow/utils';

import { useGridColumns, useGridFormSchema } from '../data';
import WorkflowRunDrawer from '../run/workflow-run-drawer.vue';
import WorkflowRunRecordList from '../run/workflow-run-record-list.vue';
import WorkflowVersionList from '../version/workflow-version-list.vue';

defineOptions({ name: 'AiWorkflow' });

const router = useRouter();

const [RunDrawer, runDrawerApi] = useVbenDrawer({
  connectedComponent: WorkflowRunDrawer,
});
const [RecordModal, recordModalApi] = useVbenModal({
  connectedComponent: WorkflowRunRecordList,
  destroyOnClose: true,
});
const [VersionModal, versionModalApi] = useVbenModal({
  connectedComponent: WorkflowVersionList,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增：进入设计页 */
function handleCreate() {
  router.push({ name: 'AiWorkflowCreate' });
}

/** 修改：进入设计页；编号保持路由参数原样 */
function handleEdit(row: AiWorkflowRespVO) {
  router.push({
    name: 'AiWorkflowUpdate',
    params: { id: String(row.id), type: 'update' },
  });
}

/** 是否可以正式运行：启用并且已发布 */
function isRunnable(row: AiWorkflowRespVO) {
  return row.status === CommonStatusEnum.ENABLE && !!row.version;
}

/** 删除 */
async function handleDelete(row: AiWorkflowRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    await deleteWorkflow(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 正式运行：读取线上版本的图，按开始节点参数填写后运行 */
async function handleRun(row: AiWorkflowRespVO) {
  const graph = await getWorkflowVersionGraph(row.id);
  if (!graph) {
    ElMessage.warning('工作流还没有发布，请先发布版本');
    return;
  }
  runDrawerApi
    .setData({
      mode: 'run',
      graph: parseWorkflowGraph(graph),
      workflowId: row.id,
      workflowName: row.name,
    } satisfies WorkflowRunDrawerData)
    .open();
}

/** 运行记录：查看工作流的历史运行 */
function handleRecords(row: AiWorkflowRespVO) {
  recordModalApi.setData({ workflowId: row.id, workflowName: row.name }).open();
}

/** 版本：版本列表、画布快照、恢复为草稿 */
function handleVersion(row: AiWorkflowRespVO) {
  versionModalApi
    .setData({
      workflowId: row.id,
      workflowName: row.name,
      onlineVersion: row.version,
      restorable: true,
    } satisfies WorkflowVersionListData)
    .open();
}

/** 复制：进入新增页，带入来源的名称、备注和画布，保存后才创建 */
function handleCopy(row: AiWorkflowRespVO) {
  router.push({ name: 'AiWorkflowCreate', query: { copyId: String(row.id) } });
}

/** 公开到广场、取消公开 */
async function handlePublicStatus(
  row: AiWorkflowRespVO,
  publicStatus: boolean,
) {
  try {
    await confirm(
      publicStatus
        ? `确认把工作流【${row.name}】公开到广场吗？公开后同租户用户可以运行、复制它的线上版本。`
        : `确认取消公开工作流【${row.name}】吗？取消后其他用户不能再运行、复制。`,
    );
  } catch {
    return;
  }
  await updateWorkflowPublicStatus(row.id, publicStatus);
  ElMessage.success(publicStatus ? '已公开到广场' : '已取消公开');
  handleRefresh();
}

/** 打开工作流广场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function handleMarket() {
  router.push({ name: 'AiWorkflowMarket' });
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
          return await getWorkflowMyPage({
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
  } as VxeTableGridOptions<AiWorkflowRespVO>,
});

let activated = false; // 是否已激活过：首次激活紧随挂载，列表已由表格首次查询

/** 从设计页返回时刷新：列表页被缓存，发布、保存后的状态需要重新读取 */
onActivated(() => {
  if (!activated) {
    activated = true;
    return;
  }
  handleRefresh();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 工作流" url="https://doc.iocoder.cn/ai/workflow/" />
    </template>
    <RunDrawer />
    <RecordModal />
    <VersionModal @restored="handleRefresh" />
    <Grid table-title="我的工作流">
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
            {
              label: '工作流广场',
              icon: 'lucide:store',
              onClick: handleMarket,
            },
          ]"
        />
      </template>
      <template #version="{ row }">
        <ElTag v-if="row.version" type="success">
          已发布 v{{ row.version }}
        </ElTag>
        <ElTag type="info" v-else>未发布</ElTag>
      </template>
      <template #publicStatus="{ row }">
        <ElTag v-if="row.publicStatus" type="primary">已公开</ElTag>
        <ElTag type="info" v-else>未公开</ElTag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['ai1:workflow:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: '运行',
              type: 'primary',
              link: true,
              auth: ['ai1:workflow:test'],
              disabled: !isRunnable(row),
              onClick: handleRun.bind(null, row),
            },
            {
              label: '运行记录',
              type: 'primary',
              link: true,
              onClick: handleRecords.bind(null, row),
            },
          ]"
          :drop-down-actions="[
            {
              label: '版本',
              type: 'primary',
              link: true,
              onClick: handleVersion.bind(null, row),
            },
            {
              label: '复制',
              type: 'primary',
              link: true,
              auth: ['ai1:workflow:create'],
              onClick: handleCopy.bind(null, row),
            },
            {
              label: '取消公开',
              type: 'primary',
              link: true,
              auth: ['ai1:workflow:update'],
              ifShow: !!row.publicStatus,
              onClick: handlePublicStatus.bind(null, row, false),
            },
            {
              label: '公开到广场',
              type: 'primary',
              link: true,
              auth: ['ai1:workflow:update'],
              ifShow: !row.publicStatus,
              disabled: !row.version,
              onClick: handlePublicStatus.bind(null, row, true),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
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

<!-- AI 工作流：运行记录。按工作流查看历史运行，可查看详情与停止运行中的记录 -->
<script lang="ts" setup>
import type { WorkflowRunRecordData } from './types';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiWorkflowRunRespVO } from '#/api/ai/workflow/run';

import { nextTick } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { isAiWorkflowRunning, isAiWorkflowWaiting } from '@vben/constants';

import { ElMessage, ElTag } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getWorkflowRunPage, stopWorkflowRun } from '#/api/ai/workflow/run';

import { useGridColumns, useGridFormSchema } from './data';
import WorkflowRunDetailModal from './workflow-run-detail-modal.vue';

defineOptions({ name: 'AiWorkflowRunRecordList' });

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: WorkflowRunDetailModal,
  destroyOnClose: true,
});

// 调用方按 destroyOnClose 打开：每次打开重新挂载表格，挂载后按当前工作流自动查询，筛选也随之清空
const [Modal, modalApi] = useVbenModal({
  footer: false,
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as WorkflowRunRecordData;
    modalApi.setState({
      title: data.workflowName ? `运行记录：${data.workflowName}` : '运行记录',
    });
    // 查看全部运行时展示工作流列
    if (!data.workflowId) {
      nextTick(() => gridApi.grid?.showColumn('workflowName'));
    }
  },
});

/** 查看运行详情 */
function handleDetail(row: AiWorkflowRunRespVO) {
  detailModalApi.setData({ runId: row.id }).open();
}

/** 停止运行 */
async function handleStop(row: AiWorkflowRunRespVO) {
  try {
    await confirm('确认停止本次运行？已发出的模型请求不会撤回。');
  } catch {
    return;
  }
  try {
    await stopWorkflowRun(row.id);
    ElMessage.success('已停止');
  } catch {
    // 流程可能已结束，刷新列表获取最新状态
  } finally {
    await gridApi.query();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 480,
    keepSource: true,
    emptyText: '暂无运行记录',
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getWorkflowRunPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            // 工作流编号原样传递，不转 Number
            workflowId: (modalApi.getData() as WorkflowRunRecordData)
              .workflowId,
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
    },
  } as VxeTableGridOptions<AiWorkflowRunRespVO>,
});
</script>

<template>
  <Modal class="w-[1080px]">
    <DetailModal @finished="gridApi.query()" />
    <Grid>
      <template #version="{ row }">
        <ElTag v-if="row.version" type="success" size="small">
          正式运行 v{{ row.version }}
        </ElTag>
        <ElTag v-else type="info" size="small">草稿调试</ElTag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '详情',
              type: 'primary',
              link: true,
              auth: ['ai1:workflow:query', 'ai1:workflow:manage'],
              onClick: handleDetail.bind(null, row),
            },
            {
              label: '停止',
              type: 'danger',
              link: true,
              auth: ['ai1:workflow:test'],
              ifShow:
                isAiWorkflowRunning(row.status) ||
                isAiWorkflowWaiting(row.status),
              onClick: handleStop.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Modal>
</template>

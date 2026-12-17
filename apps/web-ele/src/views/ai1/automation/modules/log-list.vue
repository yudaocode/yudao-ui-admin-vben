<!-- 定时任务执行日志：按任务查看执行记录，跳转到生成的对话或工作流运行 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  AiAutomationLogRespVO,
  AiAutomationRespVO,
} from '#/api/ai1/automation';

import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAutomationLogPage } from '#/api/ai1/automation';
import { cachedSessionViewKeys } from '#/views/ai1/utils';
import WorkflowRunDetailModal from '#/views/ai1/workflow/run/workflow-run-detail-modal.vue';

import { useLogGridColumns, useLogGridFormSchema } from '../data';

defineOptions({ name: 'AiAutomationLogList' });

const router = useRouter();

const [RunDetailModal, runDetailModalApi] = useVbenModal({
  connectedComponent: WorkflowRunDetailModal,
  destroyOnClose: true,
});

const [Modal, modalApi] = useVbenModal({
  footer: false,
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const row = modalApi.getData() as AiAutomationRespVO;
    modalApi.setState({ title: `执行日志：${row.name}` });
  },
});

/** 查看对话：会话页已缓存时带一次性参数 open，重新定位到该会话 */
async function handleSession(sessionId: number) {
  const target = router.resolve(
    router.hasRoute('AiSession') ? { name: 'AiSession' } : '/ai1/session',
  );
  const query: Record<string, string> = { id: String(sessionId) };
  if (cachedSessionViewKeys.size > 0) {
    query.open = '1';
  }
  await modalApi.close();
  await router.push({ path: target.path, query });
}

/** 查看工作流运行详情 */
function handleWorkflowRun(runId: number) {
  runDetailModalApi.setData({ runId }).open();
}

const [Grid] = useVbenVxeGrid({
  formOptions: {
    schema: useLogGridFormSchema(),
  },
  gridOptions: {
    columns: useLogGridColumns(),
    height: 480,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getAutomationLogPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            automationId: (modalApi.getData() as AiAutomationRespVO).id,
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
  } as VxeTableGridOptions<AiAutomationLogRespVO>,
});
</script>

<template>
  <Modal class="w-[1000px]">
    <RunDetailModal />
    <Grid>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '查看对话',
              type: 'primary',
              link: true,
              ifShow: !!row.refSessionId,
              onClick: handleSession.bind(null, row.refSessionId!),
            },
            {
              label: '查看运行',
              type: 'primary',
              link: true,
              ifShow: !row.refSessionId && !!row.refWorkflowRunId,
              onClick: handleWorkflowRun.bind(null, row.refWorkflowRunId!),
            },
          ]"
        />
      </template>
    </Grid>
  </Modal>
</template>

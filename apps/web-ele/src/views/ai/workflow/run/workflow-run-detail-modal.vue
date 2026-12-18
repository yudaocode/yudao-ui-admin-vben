<!-- AI 工作流：运行详情弹窗。查看某次运行的输入输出、节点执行与运行图回放 -->
<script lang="ts" setup>
import type { WorkflowRunDetailData } from './types';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import WorkflowRunDetail from './workflow-run-detail.vue';

defineOptions({ name: 'AiWorkflowRunDetailModal' });

const emit = defineEmits<{
  finished: []; // 运行进入终态，通知记录列表刷新
}>();

const visible = ref(false); // 弹窗是否展示；关闭时卸载详情，停止轮询
const runId = ref<number | string>(); // 运行编号

const [Modal, modalApi] = useVbenModal({
  footer: false,
  onOpenChange(isOpen: boolean) {
    visible.value = isOpen;
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as WorkflowRunDetailData;
    runId.value = data.runId;
    modalApi.setState({ title: `运行详情 #${data.runId}` });
  },
});
</script>

<template>
  <Modal class="w-[960px]">
    <WorkflowRunDetail
      v-if="visible"
      :run-id="runId"
      show-graph
      @finished="emit('finished')"
    />
  </Modal>
</template>

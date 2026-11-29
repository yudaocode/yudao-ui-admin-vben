<script lang="ts" setup>
import type { AiWorkflowApi } from '#/api/ai1/workflow';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElForm, ElFormItem, ElInput, ElMessage } from 'element-plus';

import { testWorkflow } from '#/api/ai1/workflow';

/** AI 工作流运行弹窗：按保存的工作流定义运行 */
defineOptions({ name: 'AiWorkflowRunForm' });

const workflow = ref<AiWorkflowApi.Workflow>(); // 选中的工作流
const parameters = ref('{}'); // 输入参数 JSON
const result = ref<unknown>(); // 执行结果
const running = ref(false); // 运行中
const resultText = computed(() => JSON.stringify(result.value, null, 2)); // 执行结果的展示文本

const [Modal, modalApi] = useVbenModal({
  confirmText: '运行',
  cancelText: '关闭',
  async onConfirm() {
    if (!workflow.value) {
      return;
    }
    let params: Record<string, unknown>;
    try {
      params = JSON.parse(parameters.value || '{}');
    } catch {
      ElMessage.warning('输入参数不是有效的 JSON');
      return;
    }
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      ElMessage.warning('输入参数必须是 JSON 对象');
      return;
    }
    running.value = true;
    result.value = undefined;
    modalApi.setState({ confirmLoading: true });
    try {
      result.value = await testWorkflow({ id: workflow.value.id, params });
    } finally {
      running.value = false;
      modalApi.setState({ confirmLoading: false });
    }
  },
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    workflow.value = modalApi.getData() as AiWorkflowApi.Workflow | undefined;
    parameters.value = '{}';
    result.value = undefined;
  },
});
</script>

<template>
  <Modal title="运行工作流" class="w-[640px]">
    <ElForm label-width="80px" :disabled="running">
      <ElFormItem label="流程名称">{{ workflow?.name }}</ElFormItem>
      <ElFormItem label="输入参数">
        <ElInput
          v-model="parameters"
          type="textarea"
          :rows="6"
          placeholder="请输入 JSON 对象"
        />
      </ElFormItem>
      <ElFormItem v-if="result !== undefined" label="执行结果">
        <pre
          class="m-0 max-h-[300px] w-full overflow-auto whitespace-pre-wrap break-words"
          >{{ resultText }}</pre>
      </ElFormItem>
    </ElForm>
  </Modal>
</template>

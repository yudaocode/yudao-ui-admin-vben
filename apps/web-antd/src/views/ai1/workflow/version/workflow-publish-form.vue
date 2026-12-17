<!-- AI 工作流：发布弹窗。完整校验已保存的草稿，填写发布说明后发布为新版本 -->
<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { WorkflowPublishFormData } from './types';

import type { AiWorkflowGraphError } from '#/api/ai1/workflow';

import { computed, reactive, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Alert, Form, Input, message, Spin, Tag } from 'ant-design-vue';

import {
  getWorkflow,
  publishWorkflow,
  validateWorkflow,
} from '#/api/ai1/workflow';

defineOptions({ name: 'AiWorkflowPublishForm' });

const emit = defineEmits<{
  success: [version: number]; // 发布成功，参数为新的版本号
}>();

const REMARK_MAX_LENGTH = 512; // 发布说明的长度上限
const ERROR_DISPLAY_LIMIT = 5; // 最多展示的校验错误条数

const validating = ref(false); // 草稿校验中
const workflowId = ref<number | string>(); // 工作流编号
const workflowName = ref(''); // 工作流名称
const nextVersion = ref(1); // 即将发布的版本号
const errors = ref<AiWorkflowGraphError[]>([]); // 草稿的校验错误
const unchanged = ref(false); // 草稿与线上版本一致：不能重复发布
const formData = reactive({ remark: '' });
const formRef = ref<FormInstance>();
const rules: Record<string, Rule[]> = {
  remark: [
    {
      required: true,
      whitespace: true,
      message: '发布说明不能为空',
      trigger: 'blur',
    },
    {
      max: REMARK_MAX_LENGTH,
      message: `发布说明不能超过 ${REMARK_MAX_LENGTH} 个字符`,
      trigger: 'blur',
    },
  ],
};
const publishable = computed(
  () => !validating.value && errors.value.length === 0 && !unchanged.value,
);

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!publishable.value) {
      return;
    }
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    modalApi.lock();
    try {
      const version = await publishWorkflow({
        id: workflowId.value as number,
        remark: formData.remark.trim(),
      });
      message.success(`已发布为 v${version}`);
      await modalApi.close();
      emit('success', version);
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as WorkflowPublishFormData;
    workflowId.value = data.workflowId;
    workflowName.value = '';
    errors.value = [];
    unchanged.value = false;
    formData.remark = '';
    formRef.value?.clearValidate();
    validating.value = true;
    modalApi.setState({ confirmDisabled: true });
    try {
      const workflow = await getWorkflow(data.workflowId);
      workflowName.value = workflow.name;
      nextVersion.value = (workflow.version || 0) + 1;
      unchanged.value = !!workflow.version && workflow.draftChanged === false;
      const result = await validateWorkflow({ graph: workflow.graph || '' });
      errors.value = result.errors || [];
    } catch {
      // 读取失败时关闭弹窗
      await modalApi.close();
    } finally {
      validating.value = false;
      modalApi.setState({ confirmDisabled: !publishable.value });
    }
  },
});
</script>

<template>
  <Modal title="发布工作流" class="w-[560px]" confirm-text="发 布">
    <Spin :spinning="validating">
      <div class="min-h-20 px-2">
        <div class="mb-3 flex items-center gap-2 text-sm">
          <span class="truncate font-semibold" :title="workflowName">
            {{ workflowName }}
          </span>
          <Tag color="processing" class="shrink-0">
            将发布为 v{{ nextVersion }}
          </Tag>
        </div>
        <!-- 校验结果：发布的是已保存的草稿 -->
        <Alert
          v-if="!validating && errors.length === 0 && unchanged"
          class="mb-3"
          type="warning"
          show-icon
          :message="`草稿与线上版本 v${nextVersion - 1} 一致，修改并保存后再发布`"
        />
        <Alert
          v-if="!validating && errors.length === 0 && !unchanged"
          class="mb-3"
          type="success"
          show-icon
          message="草稿校验通过，可以发布"
        />
        <Alert
          v-if="!validating && errors.length > 0"
          class="mb-3"
          type="error"
          show-icon
          :message="`草稿有 ${errors.length} 处问题，修改并保存后才能发布`"
        >
          <template #description>
            <div
              v-for="(error, index) in errors.slice(0, ERROR_DISPLAY_LIMIT)"
              :key="index"
              class="leading-5"
            >
              {{ index + 1 }}. {{ error.message }}
            </div>
            <div v-if="errors.length > ERROR_DISPLAY_LIMIT" class="leading-5">
              … 其余
              {{ errors.length - ERROR_DISPLAY_LIMIT }}
              处请在画布里点「校验」查看
            </div>
          </template>
        </Alert>
        <Form
          ref="formRef"
          :model="formData"
          :rules="rules"
          :label-col="{ style: { width: '80px' } }"
        >
          <Form.Item label="发布说明" name="remark">
            <Input.TextArea
              v-model:value="formData.remark"
              :rows="4"
              :maxlength="REMARK_MAX_LENGTH"
              show-count
              placeholder="请输入这个版本的变更说明"
            />
          </Form.Item>
        </Form>
        <div class="text-muted-foreground text-xs leading-5">
          发布后 Agent、定时任务、API
          调用将使用新版本，草稿调试不受影响；版本发布后不可修改。
        </div>
      </div>
    </Spin>
  </Modal>
</template>

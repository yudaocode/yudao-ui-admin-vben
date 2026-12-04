<script lang="ts" setup>
import type { AiAgentApi } from '#/api/ai1/agent';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createAgentMy, getAgentMy, updateAgentMy } from '#/api/ai1/agent';
import { $t } from '#/locales';

import { AGENT_FORM_DIVIDER_FIELDS, useFormSchema } from '../data';

/** AI Agent 表单：新增、修改【我的】Agent；draft 为智能创建生成的草稿，仅新增时回填 */
defineOptions({ name: 'AiAgentForm' });

const emit = defineEmits(['success']);
const formData = ref<Partial<AiAgentApi.Agent>>();
const getTitle = computed(() =>
  formData.value?.id
    ? $t('ui.actionTitle.edit', ['Agent'])
    : $t('ui.actionTitle.create', ['Agent']),
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 110,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  // 切换模型供应商时，清空已选的对话模型；回填数据时两者同时变化，不清空
  handleValuesChange: (_values, fieldsChanged) => {
    if (
      fieldsChanged.includes('providerId') &&
      !fieldsChanged.includes('modelId')
    ) {
      formApi.setFieldValue('modelId', undefined);
    }
  },
});

/** 规范化接口数据：数组字段为空时补空数组，便于表单编辑 */
function normalizeAgent(data: Partial<AiAgentApi.Agent>) {
  return {
    ...data,
    presetQuestions: data.presetQuestions ?? [],
    skillIds: data.skillIds ?? [],
    mcpIds: data.mcpIds ?? [],
    knowledgeBaseIds: data.knowledgeBaseIds ?? [],
    subAgentIds: data.subAgentIds ?? [],
  };
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    // 提交表单
    const values = await formApi.getValues();
    const data = { ...formData.value, ...values } as Record<string, any>;
    AGENT_FORM_DIVIDER_FIELDS.forEach((field) =>
      Reflect.deleteProperty(data, field),
    );
    data.sandboxConfigId = data.sandboxConfigId || undefined; // 清空时按「无」提交
    try {
      await (formData.value?.id
        ? updateAgentMy(data as AiAgentApi.Agent)
        : createAgentMy(data as AiAgentApi.Agent));
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    // 加载数据
    const data = modalApi.getData() as
      | undefined
      | {
          draft?: AiAgentApi.AgentDraft;
          id?: number;
        };
    if (data?.draft) {
      await formApi.setValues(normalizeAgent(data.draft));
      ElMessage.success('草稿已填入表单，请检查后点击「确定」保存');
      return;
    }
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getAgentMy(data.id);
      // 设置到 values
      await formApi.setValues(normalizeAgent(formData.value));
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[860px]">
    <Form class="mx-4" />
  </Modal>
</template>

<!-- Agent 新增和编辑表单：智能创建的草稿只在新增时回填 -->
<script lang="ts" setup>
import type {
  AiAgentDraftRespVO,
  AiAgentRespVO,
  AiAgentSaveReqVO,
} from '#/api/ai1/agent';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createAgentMy, getAgentMy, updateAgentMy } from '#/api/ai1/agent';
import { $t } from '#/locales';

import { AGENT_FORM_DIVIDER_FIELDS, useFormSchema } from '../../data';

defineOptions({ name: 'AiAgentForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'} Agent`);
const formData = ref<Partial<AiAgentRespVO>>();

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
function normalizeAgent(data: Partial<AiAgentRespVO>) {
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
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      // 提交请求
      const values = await formApi.getValues();
      const data = { ...formData.value, ...values } as Record<string, any>;
      AGENT_FORM_DIVIDER_FIELDS.forEach((field) =>
        Reflect.deleteProperty(data, field),
      );
      data.sandboxConfigId = data.sandboxConfigId || undefined; // 清空时按「无」提交
      await (formData.value?.id
        ? updateAgentMy(data as AiAgentSaveReqVO)
        : createAgentMy(data as AiAgentSaveReqVO));
      await modalApi.close();
      // 发送操作成功的事件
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
    const data = modalApi.getData() as
      | undefined
      | {
          draft?: AiAgentDraftRespVO;
          id?: number;
        };
    if (data?.draft) {
      await formApi.setValues(normalizeAgent(data.draft));
      ElMessage.success('草稿已填入表单，请检查后点击「确定」保存');
      return;
    }
    if (!data?.id) return;
    modalApi.lock();
    try {
      formData.value = await getAgentMy(data.id);
      await formApi.setValues(normalizeAgent(formData.value));
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-[860px]">
    <Form class="mx-4" />
  </Modal>
</template>

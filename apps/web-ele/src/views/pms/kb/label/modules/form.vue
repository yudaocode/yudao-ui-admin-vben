<!-- 文档标签新增和编辑表单 -->
<script lang="ts" setup>
import type { PmsKnowledgeDocumentLabelSaveReqVO } from '#/api/pms/kb/content/document/label';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createKnowledgeDocumentLabel,
  getKnowledgeDocumentLabel,
  updateKnowledgeDocumentLabel,
} from '#/api/pms/kb/content/document/label';

import { useLabelFormSchema } from '../data';

defineOptions({ name: 'PmsKnowledgeLabelForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}标签`);
const formData = ref<PmsKnowledgeDocumentLabelSaveReqVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useLabelFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const values = await formApi.getValues();
      const data: PmsKnowledgeDocumentLabelSaveReqVO = {
        id: formData.value?.id,
        name: values.name,
        color: values.color,
      };
      await (formData.value?.id
        ? updateKnowledgeDocumentLabel(data)
        : createKnowledgeDocumentLabel(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      ElMessage.success(formData.value?.id ? '更新成功' : '创建成功');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as undefined | { id?: number };
    if (!data?.id) {
      formData.value = undefined;
      await formApi.setValues({ name: '', color: '#409EFF' });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getKnowledgeDocumentLabel(data.id);
      await formApi.setValues(formData.value);
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-[460px]">
    <Form class="mx-4" />
  </Modal>
</template>

<!-- 知识库分组新增和编辑表单 -->
<script lang="ts" setup>
import type {
  PmsKnowledgeGroupRespVO,
  PmsKnowledgeGroupSaveReqVO,
} from '#/api/pms/kb/library/group';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createKnowledgeGroup,
  getKnowledgeGroup,
  updateKnowledgeGroup,
} from '#/api/pms/kb/library/group';

import { useGroupFormSchema } from '../data';

defineOptions({ name: 'PmsKnowledgeGroupForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}分组`);
const formData = ref<PmsKnowledgeGroupRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useGroupFormSchema(),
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
      const data: PmsKnowledgeGroupSaveReqVO = {
        id: formData.value?.id,
        name: values.name.trim(),
      };
      await (formData.value?.id
        ? updateKnowledgeGroup(data)
        : createKnowledgeGroup(data));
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
    const data = modalApi.getData() as { id?: number };
    if (!data.id) {
      formData.value = undefined;
      await formApi.setValues({ name: '' });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getKnowledgeGroup(data.id);
      await formApi.setValues({ name: formData.value.name });
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-[520px]">
    <Form class="mx-4" />
  </Modal>
</template>

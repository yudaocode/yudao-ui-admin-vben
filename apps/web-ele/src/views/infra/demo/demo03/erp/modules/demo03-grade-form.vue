<script lang="ts" setup>
import type { Demo03Grade } from '#/api/infra/demo/demo03/erp';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDemo03Grade,
  getDemo03Grade,
  updateDemo03Grade,
} from '#/api/infra/demo/demo03/erp';
import { $t } from '#/locales';

import { useDemo03GradeFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}学生班级`);
const formData = ref<Demo03Grade>();

const [Form, formApi] = useVbenForm<Demo03Grade>({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
  },
  layout: 'horizontal',
  schema: useDemo03GradeFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{ id?: number; studentId: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data: Demo03Grade = {
        ...(await formApi.getValues()),
        studentId: formData.value?.studentId,
      };
      await (formData.value?.id
        ? updateDemo03Grade(data)
        : createDemo03Grade(data));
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
    const data = modalApi.getData();
    if (!data) {
      return;
    }
    formData.value = { id: data.id, studentId: data.studentId };
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getDemo03Grade(data.id);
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
  <Modal :title="title">
    <Form class="mx-4" />
  </Modal>
</template>

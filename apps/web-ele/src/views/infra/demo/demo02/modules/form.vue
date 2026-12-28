<!-- 示例分类新增和编辑表单 -->
<script lang="ts" setup>
import type {
  Demo02CategoryRespVO,
  Demo02CategorySaveReqVO,
} from '#/api/infra/demo/demo02';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDemo02Category,
  getDemo02Category,
  updateDemo02Category,
} from '#/api/infra/demo/demo02';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}示例分类`);
const formData = ref<Partial<Demo02CategoryRespVO>>();

const [Form, formApi] = useVbenForm<Demo02CategorySaveReqVO>({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{ id?: number; parentId?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = await formApi.getValues();
      await (formData.value?.id
        ? updateDemo02Category(data)
        : createDemo02Category(data));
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
    if (!data?.id) {
      // 新增下级时，预设上级示例分类
      if (data?.parentId !== undefined) {
        await formApi.setValues({ parentId: data.parentId });
      }
      return;
    }
    formData.value = { id: data.id };
    modalApi.lock();
    try {
      formData.value = await getDemo02Category(data.id);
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

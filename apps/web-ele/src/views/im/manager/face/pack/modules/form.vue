<!-- 表情包新增和编辑表单 -->
<script lang="ts" setup>
import type {
  ImFacePackRespVO,
  ImFacePackSaveReqVO,
} from '#/api/im/manager/face/pack';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createManagerFacePack,
  getManagerFacePack,
  updateManagerFacePack,
} from '#/api/im/manager/face/pack';
import { $t } from '#/locales';

import { usePackFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}表情包`);
const formData = ref<ImFacePackRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: usePackFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as ImFacePackSaveReqVO;
      await (formData.value?.id
        ? updateManagerFacePack(data)
        : createManagerFacePack(data));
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
      await formApi.reset();
      return;
    }
    const data = modalApi.getData();
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getManagerFacePack(data.id);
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
  <Modal :title="title" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>

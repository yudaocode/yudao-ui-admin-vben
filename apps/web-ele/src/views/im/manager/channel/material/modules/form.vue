<!-- 频道素材新增和编辑表单 -->
<script lang="ts" setup>
import type {
  ImChannelMaterialRespVO,
  ImChannelMaterialSaveReqVO,
} from '#/api/im/manager/channel/material';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createManagerChannelMaterial,
  getManagerChannelMaterial,
  updateManagerChannelMaterial,
} from '#/api/im/manager/channel/material';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}素材`);
const formData = ref<ImChannelMaterialRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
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
      const data = (await formApi.getValues()) as ImChannelMaterialSaveReqVO;
      await (formData.value?.id
        ? updateManagerChannelMaterial(data)
        : createManagerChannelMaterial(data));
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
    await formApi.setValues({ type: 1 });
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getManagerChannelMaterial(data.id);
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
  <Modal :title="title" class="w-1/2">
    <Form class="mx-4" />
  </Modal>
</template>

<script lang="ts" setup>
import type {
  ProductPropertyRespVO,
  ProductPropertySaveReqVO,
} from '#/api/mall/product/property';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createProperty,
  getProperty,
  updateProperty,
} from '#/api/mall/product/property';
import { $t } from '#/locales';

import { usePropertyFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}属性`);
const formData = ref<ProductPropertyRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: usePropertyFormSchema(),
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
      const data = (await formApi.getValues()) as ProductPropertySaveReqVO;
      await (formData.value?.id ? updateProperty(data) : createProperty(data));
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
    const data = modalApi.getData() as ProductPropertyRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getProperty(data.id);
      await formApi.setValues(formData.value);
    } catch {
      await modalApi.close();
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

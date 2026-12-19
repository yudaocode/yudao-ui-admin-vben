<script lang="ts" setup>
import type {
  ProductPropertyValueRespVO,
  ProductPropertyValueSaveReqVO,
} from '#/api/mall/product/property';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createPropertyValue,
  getPropertyValue,
  updatePropertyValue,
} from '#/api/mall/product/property';
import { $t } from '#/locales';

import { useValueFormSchema } from '../data';

defineOptions({ name: 'MallPropertyValueForm' });

const emit = defineEmits<{ success: [] }>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}属性值`);
const formData = ref<ProductPropertyValueRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useValueFormSchema(),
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
      const data = (await formApi.getValues()) as ProductPropertyValueSaveReqVO;
      await (formData.value?.id
        ? updatePropertyValue(data)
        : createPropertyValue(data));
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
    const data = modalApi.getData() as ProductPropertyValueRespVO;
    if (!data || !data.id) {
      // 设置 propertyId
      await formApi.setValues(data);
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getPropertyValue(data.id);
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

<!-- 产品分类新增和编辑表单 -->
<script lang="ts" setup>
import type {
  CrmProductCategoryCreateReqVO,
  CrmProductCategoryRespVO,
} from '#/api/crm/product/category';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createProductCategory,
  getProductCategory,
  updateProductCategory,
} from '#/api/crm/product/category';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}产品分类`);
const formData = ref<CrmProductCategoryRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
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
      const data = (await formApi.getValues()) as CrmProductCategoryCreateReqVO;
      await (formData.value?.id
        ? updateProductCategory(data)
        : createProductCategory(data));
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
    let data = modalApi.getData() as CrmProductCategoryRespVO;
    if (!data || !data.id) {
      // 新增时带入上级分类
      await formApi.setValues(data);
      return;
    }
    modalApi.lock();
    try {
      if (data.id) {
        data = await getProductCategory(data.id);
      }
      formData.value = data;
      await formApi.setValues(data);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-2/5" :title="title">
    <Form class="mx-4" />
  </Modal>
</template>

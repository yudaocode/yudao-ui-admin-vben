<!-- 商品分类新增和编辑表单 -->
<script lang="ts" setup>
import type {
  ProductCategoryRespVO,
  ProductCategorySaveReqVO,
} from '#/api/mall/product/category';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createCategory,
  getCategory,
  updateCategory,
} from '#/api/mall/product/category';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}商品分类`);
const formData = ref<ProductCategoryRespVO>();

const [Form, formApi] = useVbenForm({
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

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    // 提交请求
    const data = (await formApi.getValues()) as ProductCategorySaveReqVO;
    try {
      await (formData.value?.id ? updateCategory(data) : createCategory(data));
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
    let data = modalApi.getData() as ProductCategoryRespVO;
    if (!data) {
      return;
    }
    modalApi.lock();
    try {
      if (data.id) {
        data = await getCategory(data.id);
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
  <Modal :title="title" class="w-1/4">
    <Form class="mx-4" />
  </Modal>
</template>

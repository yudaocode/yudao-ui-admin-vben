<!-- 商品分类新增和编辑表单 -->
<script lang="ts" setup>
import type {
  WmsItemCategoryRespVO,
  WmsItemCategorySaveReqVO,
} from '#/api/wms/md/item/category';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createItemCategory,
  getItemCategory,
  updateItemCategory,
} from '#/api/wms/md/item/category';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

defineOptions({ name: 'WmsItemCategoryForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}商品分类`);
const formData = ref<Partial<WmsItemCategoryRespVO>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: [],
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
      const data = (await formApi.getValues()) as WmsItemCategorySaveReqVO;
      await (formData.value?.id
        ? updateItemCategory(data)
        : createItemCategory(data));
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
    formApi.setState({ schema: useFormSchema(formApi) });
    const data = modalApi.getData();
    if (!data?.id) {
      formData.value = data;
      await formApi.setValues({
        sort: 0,
        status: CommonStatusEnum.ENABLE,
        ...data,
      });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getItemCategory(data.id);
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
  <Modal :title="title" class="w-1/4">
    <Form class="mx-4" />
  </Modal>
</template>

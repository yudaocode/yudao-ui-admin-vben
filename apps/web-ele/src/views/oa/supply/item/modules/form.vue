<!-- 办公用品新增和编辑表单 -->
<script lang="ts" setup>
import type {
  OaSupplyItemRespVO,
  OaSupplyItemSaveReqVO,
} from '#/api/oa/supply/item';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSupplyItem,
  getSupplyItem,
  updateSupplyItem,
} from '#/api/oa/supply/item';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}办公用品`);
const formData = ref<OaSupplyItemRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交表单
      const data = (await formApi.getValues()) as OaSupplyItemSaveReqVO;
      await (formData.value?.id
        ? updateSupplyItem(data)
        : createSupplyItem(data));
      // 关闭并提示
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
    const data = modalApi.getData() as OaSupplyItemRespVO;
    if (!data || !data.id) {
      // 新增时，默认带入列表筛选的类别
      if (data?.category) {
        await formApi.setValues({ category: data.category });
      }
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getSupplyItem(data.id);
      // 设置到 values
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

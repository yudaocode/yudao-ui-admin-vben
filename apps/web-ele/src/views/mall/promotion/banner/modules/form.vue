<!-- Banner 新增和编辑表单 -->
<script lang="ts" setup>
import type {
  BannerRespVO,
  BannerSaveReqVO,
} from '#/api/mall/promotion/banner';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createBanner,
  getBanner,
  updateBanner,
} from '#/api/mall/promotion/banner';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}Banner`);
const formData = ref<BannerRespVO>();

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
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as BannerSaveReqVO;
      await (formData.value?.id ? updateBanner(data) : createBanner(data));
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
    const data = modalApi.getData() as BannerRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getBanner(data.id);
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
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>

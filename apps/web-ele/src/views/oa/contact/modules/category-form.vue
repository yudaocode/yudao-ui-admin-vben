<script lang="ts" setup>
import type { OaContactCategoryRespVO } from '#/api/oa/contact/category';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createContactCategory,
  getContactCategory,
  updateContactCategory,
} from '#/api/oa/contact/category';
import { $t } from '#/locales';

import { useCategoryFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}联系人分类`,
);
const formData = ref<OaContactCategoryRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useCategoryFormSchema(),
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
      const data = (await formApi.getValues()) as OaContactCategoryRespVO;
      await (formData.value?.id
        ? updateContactCategory(data)
        : createContactCategory(data));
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
    const data = modalApi.getData() as OaContactCategoryRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getContactCategory(data.id);
      // 设置到 values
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
  <Modal :title="title" class="w-[480px]">
    <Form class="mx-4" />
  </Modal>
</template>

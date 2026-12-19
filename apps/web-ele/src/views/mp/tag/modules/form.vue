<!-- 公众号标签新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MpTagCreateReqVO,
  MpTagRespVO,
  MpTagUpdateReqVO,
} from '#/api/mp/tag';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createTag, getTag, updateTag } from '#/api/mp/tag';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}公众号标签`,
);
const formData = ref<MpTagRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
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
      // 提交表单
      const values = await formApi.getValues();
      await (formData.value?.id
        ? updateTag(values as MpTagUpdateReqVO)
        : createTag(values as MpTagCreateReqVO));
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
    const data = modalApi.getData() as { accountId: number; row: MpTagRespVO };
    if (!data?.accountId) {
      return;
    }
    await formApi.setValues({ accountId: data.accountId });
    if (!data.row) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getTag(data.row.id);
      // 设置到 values
      await formApi.setValues(formData.value);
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

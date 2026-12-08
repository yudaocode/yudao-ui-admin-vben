<script lang="ts" setup>
import type {
  FmsDigestRespVO,
  FmsDigestSaveReqVO,
} from '#/api/fms/config/digest';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { createDigest, updateDigest } from '#/api/fms/config/digest';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits(['success']);

const formData = ref<FmsDigestRespVO>();

const getTitle = computed(() =>
  formData.value?.id
    ? $t('ui.actionTitle.edit', ['常用摘要'])
    : $t('ui.actionTitle.create', ['常用摘要']),
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 92,
  },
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
    const values = await formApi.getValues();
    const data: FmsDigestSaveReqVO = {
      id: values.id,
      accountSetId: values.accountSetId,
      content: values.content,
    };
    try {
      await (formData.value?.id ? updateDigest(data) : createDigest(data));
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
    const data = modalApi.getData() as FmsDigestRespVO;
    if (!data?.id) {
      await formApi.setValues({
        accountSetId: data?.accountSetId,
        content: '',
      });
      return;
    }
    formData.value = data;
    await formApi.setValues(data);
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[620px]">
    <Form class="mx-4" />
  </Modal>
</template>

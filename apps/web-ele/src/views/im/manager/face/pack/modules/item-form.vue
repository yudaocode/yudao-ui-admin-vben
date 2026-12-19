<script lang="ts" setup>
import type {
  ImFacePackItemRespVO,
  ImFacePackItemSaveReqVO,
} from '#/api/im/manager/face/item';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createManagerFacePackItem,
  getManagerFacePackItem,
  updateManagerFacePackItem,
} from '#/api/im/manager/face/item';
import { $t } from '#/locales';
import { probeManagerImageSize } from '#/views/im/utils';

import { useItemFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}表情`);
const formData = ref<ImFacePackItemRespVO>();
const packId = ref(0);
const lastUrl = ref('');

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  handleValuesChange(values, fieldsChanged) {
    if (fieldsChanged.includes('url')) {
      void applyImageSize(values.url as string | undefined);
    }
  },
  schema: useItemFormSchema(),
  showDefaultActions: false,
});

/** 回填图片尺寸 */
async function applyImageSize(url?: string) {
  if (!url) {
    lastUrl.value = '';
    await formApi.setFieldValue('width', undefined);
    await formApi.setFieldValue('height', undefined);
    return;
  }
  if (url === lastUrl.value) {
    return;
  }
  lastUrl.value = url;
  try {
    const size = await probeManagerImageSize(url);
    await formApi.setFieldValue('width', size.width);
    await formApi.setFieldValue('height', size.height);
  } catch {
    ElMessage.warning('图片尺寸探测失败，请手动填写宽高');
  }
}

const [Modal, modalApi] = useVbenModal<{ id?: number; packId?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as ImFacePackItemSaveReqVO;
      data.packId = data.packId || packId.value;
      await (formData.value?.id
        ? updateManagerFacePackItem(data)
        : createManagerFacePackItem(data));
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
      lastUrl.value = '';
      await formApi.reset();
      return;
    }
    const data = modalApi.getData();
    packId.value = data?.packId || 0;
    await formApi.setValues({ packId: packId.value, sort: 0 });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getManagerFacePackItem(data.id);
      lastUrl.value = formData.value.url;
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
  <Modal :title="title" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>

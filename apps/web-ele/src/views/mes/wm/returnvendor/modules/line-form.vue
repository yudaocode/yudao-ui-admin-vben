<script lang="ts" setup>
import type {
  MesWmReturnVendorLineRespVO,
  MesWmReturnVendorLineSaveReqVO,
} from '#/api/mes/wm/returnvendor/line';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createReturnVendorLine,
  getReturnVendorLine,
  updateReturnVendorLine,
} from '#/api/mes/wm/returnvendor/line';
import { $t } from '#/locales';

import { useLineFormSchema } from '../data';

const emit = defineEmits(['success']);
const formData = ref<MesWmReturnVendorLineRespVO>();
const returnId = ref<number>(); // 所属退货单编号

const getTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', ['供应商退货单行'])
    : $t('ui.actionTitle.create', ['供应商退货单行']);
});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-3',
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    // 提交表单
    const data = (await formApi.getValues()) as MesWmReturnVendorLineSaveReqVO;
    data.returnId = returnId.value as number;
    try {
      await (formData.value?.id
        ? updateReturnVendorLine({ ...data, id: formData.value.id })
        : createReturnVendorLine(data));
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
    // 加载数据
    const data = modalApi.getData() as {
      id?: number;
      returnId: number;
      vendorId?: number;
    };
    returnId.value = data.returnId;
    formApi.setState({ schema: useLineFormSchema(data.vendorId, formApi) });
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getReturnVendorLine(data.id);
      // 设置到 values
      await formApi.setValues(formData.value);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-3/5">
    <Form class="mx-4" />
  </Modal>
</template>

<!-- 杂项入库单行新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmMiscReceiptLineRespVO,
  MesWmMiscReceiptLineSaveReqVO,
} from '#/api/mes/wm/misc-receipt/line';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createMiscReceiptLine,
  getMiscReceiptLine,
  updateMiscReceiptLine,
} from '#/api/mes/wm/misc-receipt/line';
import { $t } from '#/locales';

import { useLineFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}物料`);
const formData = ref<Partial<MesWmMiscReceiptLineRespVO>>();
const receiptId = ref<number>(); // 所属入库单编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useLineFormSchema(),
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
    try {
      const data = (await formApi.getValues()) as MesWmMiscReceiptLineSaveReqVO;
      data.receiptId = receiptId.value as number;
      await (formData.value?.id
        ? updateMiscReceiptLine({ ...data, id: formData.value.id })
        : createMiscReceiptLine(data));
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
    formApi.setState({ schema: useLineFormSchema(formApi) });
    const data = modalApi.getData() as {
      id?: number;
      receiptId: number;
    };
    receiptId.value = data.receiptId;
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getMiscReceiptLine(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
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
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
  </Modal>
</template>

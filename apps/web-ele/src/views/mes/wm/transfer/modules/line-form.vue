<!-- 转移单行新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmTransferLineRespVO,
  MesWmTransferLineSaveReqVO,
} from '#/api/mes/wm/transfer/line';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getMaterialStock } from '#/api/mes/wm/material-stock';
import {
  createTransferLine,
  getTransferLine,
  updateTransferLine,
} from '#/api/mes/wm/transfer/line';
import { $t } from '#/locales';

import { useLineFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}调拨物料`);
const formData = ref<Partial<MesWmTransferLineRespVO>>();
const transferId = ref<number>(); // 所属转移单编号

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
    try {
      const data = (await formApi.getValues()) as MesWmTransferLineSaveReqVO;
      data.transferId = transferId.value as number;
      await (formData.value?.id
        ? updateTransferLine({ ...data, id: formData.value.id })
        : createTransferLine(data));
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
    const data = modalApi.getData() as { id?: number; transferId: number };
    transferId.value = data.transferId;
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getTransferLine(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
      // 编辑时按当前库存在库量作为数量上限
      let quantityMax: number | undefined;
      if (formData.value.materialStockId) {
        const stock = await getMaterialStock(formData.value.materialStockId);
        quantityMax = stock?.quantity;
      }
      await formApi.setValues({ ...formData.value, quantityMax });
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

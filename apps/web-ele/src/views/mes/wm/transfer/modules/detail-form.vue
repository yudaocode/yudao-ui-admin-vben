<!-- 转移单明细新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmTransferDetailRespVO,
  MesWmTransferDetailSaveReqVO,
} from '#/api/mes/wm/transfer/detail';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createTransferDetail,
  getTransferDetail,
  updateTransferDetail,
} from '#/api/mes/wm/transfer/detail';
import { $t } from '#/locales';

import { useDetailFormSchema } from '../data';

const emit = defineEmits<{ success: [lineId: number] }>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}调拨明细`);
const formData = ref<Partial<MesWmTransferDetailRespVO>>();
const transferId = ref<number>(); // 所属转移单编号
const lineId = ref<number>(); // 所属转移单行编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useDetailFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2',
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesWmTransferDetailSaveReqVO;
      data.transferId = transferId.value as number;
      data.lineId = lineId.value as number;
      await (formData.value?.id
        ? updateTransferDetail({ ...data, id: formData.value.id })
        : createTransferDetail(data));
      // 关闭并提示
      await modalApi.close();
      emit('success', lineId.value!);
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
    const data = modalApi.getData() as {
      detailId?: number;
      itemId?: number;
      lineId: number;
      transferId: number;
    };
    transferId.value = data.transferId;
    lineId.value = data.lineId;
    if (data.detailId) {
      modalApi.lock();
      try {
        const detail = await getTransferDetail(data.detailId);
        if (!detail) {
          ElMessage.warning('记录不存在或已删除');
          await modalApi.close();
          return;
        }
        formData.value = detail;
        await formApi.setValues(formData.value);
      } finally {
        modalApi.unlock();
      }
    } else if (data.itemId) {
      await formApi.setFieldValue('itemId', data.itemId);
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>

<!-- 收货明细新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmOutsourceReceiptDetailRespVO,
  MesWmOutsourceReceiptDetailSaveReqVO,
} from '#/api/mes/wm/outsource-receipt/detail';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createOutsourceReceiptDetail,
  getOutsourceReceiptDetail,
  updateOutsourceReceiptDetail,
} from '#/api/mes/wm/outsource-receipt/detail';
import { $t } from '#/locales';

import { useDetailFormSchema } from '../data';

const emit = defineEmits<{ success: [lineId: number] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}收货明细`);
const formData = ref<MesWmOutsourceReceiptDetailRespVO>();
const receiptId = ref<number>(); // 所属入库单编号
const lineId = ref<number>(); // 所属入库单行编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useDetailFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2',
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
      const data =
        (await formApi.getValues()) as MesWmOutsourceReceiptDetailSaveReqVO;
      data.receiptId = receiptId.value as number;
      data.lineId = lineId.value as number;
      // 提交请求
      await (formData.value?.id
        ? updateOutsourceReceiptDetail({ ...data, id: formData.value.id })
        : createOutsourceReceiptDetail(data));
      await modalApi.close();
      // 发送操作成功的事件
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
    formApi.setState({ schema: useDetailFormSchema(formApi) });
    const data = modalApi.getData() as {
      detailId?: number;
      itemId?: number;
      lineId: number;
      receiptId: number;
    };
    receiptId.value = data.receiptId;
    lineId.value = data.lineId;
    if (data.detailId) {
      modalApi.lock();
      try {
        const detail = await getOutsourceReceiptDetail(data.detailId);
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
  <Modal :title="title" class="w-1/2">
    <Form class="mx-4" />
  </Modal>
</template>

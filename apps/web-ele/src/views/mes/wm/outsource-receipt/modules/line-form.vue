<!-- 外协入库单行新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmOutsourceReceiptLineRespVO,
  MesWmOutsourceReceiptLineSaveReqVO,
} from '#/api/mes/wm/outsource-receipt/line';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createOutsourceReceiptLine,
  getOutsourceReceiptLine,
  updateOutsourceReceiptLine,
} from '#/api/mes/wm/outsource-receipt/line';
import { $t } from '#/locales';

import { useLineFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}外协入库单行`,
);
const formData = ref<MesWmOutsourceReceiptLineRespVO>();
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
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as {
        batchCode?: string; // 表单只读展示字段，后端 SaveReqVO 无此字段
      } & MesWmOutsourceReceiptLineSaveReqVO;
      data.receiptId = receiptId.value as number;
      // 批次号由后端自动生成，不提交
      delete data.batchCode;
      // 提交请求
      await (formData.value?.id
        ? updateOutsourceReceiptLine({ ...data, id: formData.value.id })
        : createOutsourceReceiptLine(data));
      await modalApi.close();
      // 发送操作成功的事件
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
      const detail = await getOutsourceReceiptLine(data.id);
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

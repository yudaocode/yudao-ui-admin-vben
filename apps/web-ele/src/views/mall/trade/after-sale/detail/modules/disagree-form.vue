<script setup lang="ts">
import type {
  AfterSaleDetailRespVO,
  AfterSaleDisagreeReqVO,
} from '#/api/mall/trade/after-sale';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { disagreeAfterSale } from '#/api/mall/trade/after-sale';

import { useDisagreeFormSchema } from '../../data';

const emit = defineEmits<{ success: [] }>();
const formData = ref<AfterSaleDetailRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useDisagreeFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    // 提交表单
    try {
      const data = (await formApi.getValues()) as AfterSaleDisagreeReqVO;
      await disagreeAfterSale(data);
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
      afterSale: AfterSaleDetailRespVO;
    };
    if (!data?.afterSale) {
      return;
    }
    formData.value = data.afterSale;
    modalApi.lock();
    try {
      // 设置表单数据
      await formApi.setValues(formData.value);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="拒绝售后" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>

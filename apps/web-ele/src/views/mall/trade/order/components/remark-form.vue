<script lang="ts" setup>
import type {
  TradeOrderDeliveryReqVO,
  TradeOrderDetailRespVO,
  TradeOrderRemarkReqVO,
} from '#/api/mall/trade/order';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { updateOrderRemark } from '#/api/mall/trade/order';
import { $t } from '#/locales';

import { useRemarkFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const formData = ref<TradeOrderDeliveryReqVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useRemarkFormSchema(),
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
      // 提交请求
      const data = (await formApi.getValues()) as TradeOrderRemarkReqVO;
      await updateOrderRemark(data);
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
    const data = modalApi.getData() as TradeOrderDetailRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      await formApi.setValues({
        id: data.id,
        remark: data.remark || '',
      });
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="订单备注" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>

<script lang="ts" setup>
import type {
  TradeOrderDeliveryReqVO,
  TradeOrderDetailRespVO,
} from '#/api/mall/trade/order';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { deliveryOrder } from '#/api/mall/trade/order';
import { $t } from '#/locales';

import { useDeliveryFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const formData = ref({
  id: 0,
  expressType: 'express',
  logisticsId: undefined,
  logisticsNo: '',
});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useDeliveryFormSchema(),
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
      const data = await formApi.getValues();
      if (data.expressType === 'none') {
        // 无需发货的情况
        data.logisticsId = 0;
        data.logisticsNo = '';
      }
      await deliveryOrder(data as TradeOrderDeliveryReqVO);
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as TradeOrderDetailRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = data as any;
      formData.value.expressType = data.logisticsId === 0 ? 'none' : 'express';
      await formApi.setValues(formData.value);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="发货" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>

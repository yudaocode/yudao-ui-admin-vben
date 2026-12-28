<script lang="ts" setup>
import type { TradeOrderDetailRespVO } from '#/api/mall/trade/order';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { fenToYuan, formatFenToYuan, yuanToFen } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { updateOrderPrice } from '#/api/mall/trade/order';
import { $t } from '#/locales';

import { usePriceFormSchema } from '../../data';

const emit = defineEmits<{ success: [] }>();

const formData = ref({
  id: 0,
  payPrice: '0',
  adjustPrice: 0,
  newPayPrice: '0',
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
  schema: usePriceFormSchema(),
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
      await updateOrderPrice({
        id: data.id,
        adjustPrice: yuanToFen(data.adjustPrice), // 转换为分
      });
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
      formData.value.id = data.id;
      formData.value.payPrice = formatFenToYuan(data.payPrice || 0);
      formData.value.adjustPrice = fenToYuan(data.adjustPrice || 0);
      formData.value.newPayPrice = formData.value.payPrice;
      await formApi.setValues(formData.value);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-1/3" :title="$t('ui.actionTitle.edit', ['订单价格'])">
    <Form class="mx-4" />
  </Modal>
</template>

<script lang="ts" setup>
import type { TradeOrderDetailRespVO } from '#/api/mall/trade/order';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { pickUpOrderByVerifyCode } from '#/api/mall/trade/order';

import OrderDetail from '../../../order/detail/index.vue';

const emit = defineEmits<{ success: [] }>();
const orderId = ref(0);
const pickUpVerifyCode = ref('');

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as {
      order: TradeOrderDetailRespVO;
      pickUpVerifyCode: string;
    };
    orderId.value = data.order.id!;
    pickUpVerifyCode.value = data.pickUpVerifyCode;
  },
  async onConfirm() {
    modalApi.lock();
    try {
      await pickUpOrderByVerifyCode(pickUpVerifyCode.value);
      ElMessage.success('核销成功');
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="订单详情" confirm-text="确认核销" class="w-4/5">
    <OrderDetail v-if="orderId" :id="orderId" :show-pick-up="false" />
  </Modal>
</template>

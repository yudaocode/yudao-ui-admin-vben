<script lang="ts" setup>
import type { PayTransferRespVO } from '#/api/pay/transfer';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { getTransfer } from '#/api/pay/transfer';
import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

const detailData = ref<PayTransferRespVO>();

const [Descriptions] = useDescription({
  bordered: true,
  column: 2,
  schema: useDetailSchema(),
});

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detailData.value = undefined;
      return;
    }
    const data = modalApi.getData() as { id?: number };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      detailData.value = await getTransfer(data.id);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    title="转账单详情"
    class="w-1/2"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="detailData" />
  </Modal>
</template>

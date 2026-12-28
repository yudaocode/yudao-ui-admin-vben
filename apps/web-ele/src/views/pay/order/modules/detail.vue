<script lang="ts" setup>
import type { PayOrderDetailsRespVO } from '#/api/pay/order';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { getOrderDetail } from '#/api/pay/order';
import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

const detailData = ref<PayOrderDetailsRespVO>();

const [Descriptions] = useDescription({
  border: true,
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
      const res = await getOrderDetail(data.id);
      if (!res) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      detailData.value = res;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>
<template>
  <Modal
    title="订单详情"
    class="w-1/2"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="detailData" />
  </Modal>
</template>

<script lang="ts" setup>
import type { NotifyMessageRespVO } from '#/api/system/notify/message';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

const detailData = ref<NotifyMessageRespVO>();

const [Descriptions] = useDescription({
  bordered: true,
  column: 1,
  schema: useDetailSchema(),
});

const [Modal, modalApi] = useVbenModal<NotifyMessageRespVO>({
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detailData.value = undefined;
      return;
    }
    // 列表行即详情数据，不再请求
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    detailData.value = data;
  },
});
</script>

<template>
  <Modal
    title="站内信详情"
    class="w-1/3"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="detailData" />
  </Modal>
</template>

<script lang="ts" setup>
import type { SmsLogRespVO } from '#/api/system/sms/log';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

const detailData = ref<SmsLogRespVO>();

const [Descriptions] = useDescription({
  bordered: true,
  column: 2,
  schema: useDetailSchema(),
});

const [Modal, modalApi] = useVbenModal<SmsLogRespVO>({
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
    title="短信日志详情"
    class="w-[1280px]"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="detailData" />
  </Modal>
</template>

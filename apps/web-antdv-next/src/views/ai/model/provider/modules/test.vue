<script lang="ts" setup>
import type { AiModelProviderApi } from '#/api/ai/model/provider';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { testModelProvider } from '#/api/ai/model/provider';
import { useDescription } from '#/components/description';

import { useTestDetailSchema } from '../data';

const providerName = ref('');
const result = ref<AiModelProviderApi.ProviderConnect>();

const [Descriptions] = useDescription({
  bordered: true,
  column: 1,
  schema: useTestDetailSchema(() => providerName.value),
});

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      result.value = undefined;
      return;
    }
    // 发起连通测试
    const data = modalApi.getData() as { id: number; name: string };
    if (!data?.id) {
      return;
    }
    providerName.value = data.name;
    modalApi.lock();
    try {
      result.value = await testModelProvider(data.id);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    title="连通测试结果"
    class="w-1/3"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="result ?? {}" />
  </Modal>
</template>

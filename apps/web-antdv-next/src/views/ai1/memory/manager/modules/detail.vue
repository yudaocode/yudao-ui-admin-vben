<script lang="ts" setup>
import type { AiMemoryApi } from '#/api/ai1/memory';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Divider, Empty } from 'antdv-next';

import { useDescription } from '#/components/description';
import { MarkdownView } from '#/components/markdown-view';

import { useDetailSchema } from '../data';

/** AI 长期记忆详情弹窗 */
defineOptions({ name: 'AiMemoryDetail' });

const memory = ref<AiMemoryApi.Memory>(); // 当前记忆

const [Descriptions] = useDescription({
  bordered: true,
  column: 2,
  schema: useDetailSchema(),
});

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      memory.value = undefined;
      return;
    }
    memory.value = modalApi.getData() as AiMemoryApi.Memory;
  },
});
</script>

<template>
  <Modal
    title="长期记忆详情"
    class="w-[800px]"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="memory" />
    <Divider title-placement="start">记忆内容</Divider>
    <MarkdownView v-if="memory?.content" :content="memory.content" />
    <Empty
      v-else
      description="暂无记忆内容"
      :image="Empty.PRESENTED_IMAGE_SIMPLE"
    />
  </Modal>
</template>

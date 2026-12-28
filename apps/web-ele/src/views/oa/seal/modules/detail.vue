<script lang="ts" setup>
import type { OaSealRespVO } from '#/api/oa/seal';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElImage } from 'element-plus';

import { getSeal } from '#/api/oa/seal';
import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

const detailData = ref<OaSealRespVO>(); // 印章详情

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
    const data = modalApi.getData() as { id: number };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      detailData.value = await getSeal(data.id);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    title="印章详情"
    class="w-[800px]"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="detailData">
      <template #picUrl="{ data }">
        <ElImage
          v-if="data?.picUrl"
          :src="data.picUrl"
          :preview-src-list="[data.picUrl]"
          preview-teleported
          fit="contain"
          class="h-25 w-25"
        />
      </template>
    </Descriptions>
  </Modal>
</template>

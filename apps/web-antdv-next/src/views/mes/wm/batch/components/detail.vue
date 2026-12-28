<script lang="ts" setup>
import type { MesWmBatchRespVO } from '#/api/mes/wm/batch';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { getBatch } from '#/api/mes/wm/batch';
import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

const detailData = ref<MesWmBatchRespVO>(); // 当前批次详情

const [Descriptions] = useDescription({
  bordered: true,
  column: 3,
  schema: useDetailSchema(),
  useCard: false,
});

const [Modal, modalApi] = useVbenModal({
  showCancelButton: false,
  showConfirmButton: false,
  async onOpenChange(isOpen) {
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
      detailData.value = await getBatch(data.id);
    } finally {
      modalApi.unlock();
    }
  },
});

/** 供父组件打开批次详情弹窗 */
defineExpose({
  open: (id: number) => modalApi.setData({ id }).open(),
});
</script>

<template>
  <Modal title="批次详情" class="w-3/5">
    <Descriptions class="mx-4" :data="detailData" />
  </Modal>
</template>

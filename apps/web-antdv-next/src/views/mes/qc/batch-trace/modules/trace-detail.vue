<!-- 批次追溯详情弹窗 -->
<script lang="ts" setup>
import type { MesWmBatchRespVO } from '#/api/mes/wm/batch';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Tabs } from 'antdv-next';

import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';
import TraceList from './trace-list.vue';

const detailData = ref<MesWmBatchRespVO>(); // 当前批次详情
const subTabsName = ref<'backward' | 'forward'>('forward'); // 当前激活的追溯方向
const traceTabItems = [
  { key: 'forward', label: '向前追溯' },
  { key: 'backward', label: '向后追溯' },
];

const [Descriptions] = useDescription({
  bordered: true,
  column: 3,
  schema: useDetailSchema(),
});

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen) {
    if (!isOpen) {
      detailData.value = undefined;
      return;
    }
    detailData.value = modalApi.getData() as MesWmBatchRespVO;
    subTabsName.value = 'forward';
  },
});
</script>

<template>
  <Modal
    title="批次追溯"
    class="w-4/5"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions class="mx-4 mt-2" :data="detailData" />
    <Tabs
      v-if="detailData?.code"
      v-model:active-key="subTabsName"
      :items="traceTabItems"
      class="mx-4 mt-4"
      type="card"
    >
      <template #contentRender="{ item }">
        <TraceList
          v-if="item.key === 'forward'"
          :batch-code="detailData.code"
          direction="forward"
        />
        <TraceList
          v-else-if="item.key === 'backward'"
          :batch-code="detailData.code"
          direction="backward"
        />
      </template>
    </Tabs>
  </Modal>
</template>

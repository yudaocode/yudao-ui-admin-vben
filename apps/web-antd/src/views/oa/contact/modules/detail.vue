<script lang="ts" setup>
import type { OaContactRespVO } from '#/api/oa/contact';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Avatar } from 'ant-design-vue';

import { getContact } from '#/api/oa/contact';
import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

const detailData = ref<OaContactRespVO>(); // 联系人详情

const [Descriptions] = useDescription({
  bordered: true,
  column: 1,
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
      detailData.value = await getContact(data.id);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    title="联系人详情"
    class="w-1/2"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="detailData">
      <template #name="{ data }">
        <div class="flex items-center gap-2">
          <Avatar :src="data?.avatar" :size="32" />
          <span>{{ data?.name }}</span>
        </div>
      </template>
    </Descriptions>
  </Modal>
</template>

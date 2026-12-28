<script lang="ts" setup>
import type { MailLogRespVO } from '#/api/system/mail/log';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { getMailLog } from '#/api/system/mail/log';
import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

const detailData = ref<MailLogRespVO>();

const [Descriptions] = useDescription({
  bordered: true,
  column: 2,
  schema: useDetailSchema(),
});

const [Modal, modalApi] = useVbenModal<MailLogRespVO>({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detailData.value = undefined;
      return;
    }
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      detailData.value = await getMailLog(data.id);
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    title="邮件日志详情"
    class="w-[1280px]"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="detailData">
      <template #templateContent="{ data }">
        <div v-dompurify-html="data?.templateContent || ''"></div>
      </template>
    </Descriptions>
  </Modal>
</template>

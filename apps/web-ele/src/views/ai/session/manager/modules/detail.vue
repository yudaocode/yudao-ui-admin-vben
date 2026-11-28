<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSessionApi } from '#/api/ai/session';
import type { AiSessionMessageApi } from '#/api/ai/session/message';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';

import { ElDivider } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSessionMessagePage } from '#/api/ai/session/message';
import { useDescription } from '#/components/description';

import { useDetailSchema, useMessageGridColumns } from '../data';

const formData = ref<AiSessionApi.Session>(); // 当前查看的会话

const { hasAccessByCodes } = useAccess();
const showMessageGrid = computed(
  () =>
    !!formData.value?.id && hasAccessByCodes(['ai:session:query-message']),
); // 有正文权限时才挂载消息表格，挂载后由 Grid 自动加载

const [Descriptions] = useDescription({
  border: true,
  column: 2,
  schema: useDetailSchema(),
});

const [Grid] = useVbenVxeGrid({
  gridOptions: {
    columns: useMessageGridColumns(),
    height: 400,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          return await getSessionMessagePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            sessionId: formData.value!.id,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
    },
  } as VxeTableGridOptions<AiSessionMessageApi.SessionMessage>,
});

const [Modal, modalApi] = useVbenModal({
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as AiSessionApi.Session;
    if (!data?.id) {
      return;
    }
    formData.value = data;
  },
});
</script>

<template>
  <Modal
    title="会话明细"
    class="w-[1100px]"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Descriptions :data="formData" />
    <template v-if="showMessageGrid">
      <ElDivider content-position="left">会话消息</ElDivider>
      <Grid :key="formData!.id" />
    </template>
  </Modal>
</template>

<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSessionApi } from '#/api/ai1/session';
import type { AiSessionMessageApi } from '#/api/ai1/session/message';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';

import { ElDivider } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSessionMessagePage } from '#/api/ai1/session/message';
import { useDescription } from '#/components/description';
import { formatSessionMessageExtraText } from '#/views/ai1/utils/format';
import { getSessionMessageText } from '#/views/ai1/utils/session';

import { useDetailSchema, useMessageGridColumns } from '../data';

const formData = ref<AiSessionApi.Session>(); // 当前查看的会话

const { hasAccessByCodes } = useAccess();
const showMessageGrid = computed(
  () =>
    !!formData.value?.id && hasAccessByCodes(['ai1:session:query-message']),
); // 有正文权限时才挂载消息表格，挂载后由 Grid 自动加载

const [Descriptions] = useDescription({
  border: true,
  column: 3,
  schema: useDetailSchema(),
});

const [Grid] = useVbenVxeGrid({
  gridOptions: {
    columns: useMessageGridColumns(),
    height: 420,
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
      <ElDivider content-position="left">消息正文</ElDivider>
      <Grid :key="formData!.id">
        <template #content="{ row }">
          <!-- 只读查看：正文按纯文本展示，不渲染 Markdown，不触发图片等外部请求 -->
          <div
            v-if="getSessionMessageText(row)"
            class="whitespace-pre-wrap break-words"
            v-text="getSessionMessageText(row)"
          ></div>
          <span v-else class="text-muted-foreground">（无正文）</span>
          <!-- 思考、工具、引用只给数量；附件只给文件名 -->
          <div
            v-if="formatSessionMessageExtraText(row)"
            class="mt-1 break-words text-xs text-muted-foreground"
          >
            {{ formatSessionMessageExtraText(row) }}
          </div>
        </template>
      </Grid>
    </template>
  </Modal>
</template>

<script lang="ts" setup>
import type { AiSessionMessageApi } from '#/api/ai1/session/message';

import { IconifyIcon } from '@vben/icons';
import { getFileIcon } from '@vben/utils';

/** AI 会话用户消息的附件：文件名标签，有访问地址时可点击打开 */
defineOptions({ name: 'AiSessionMessageFiles' });

defineProps<{
  attachments?: AiSessionMessageApi.SessionMessageAttachment[]; // 附件
}>();

/** 点击文件 */
function handleFileClick(url?: string) {
  if (url) {
    window.open(url, '_blank');
  }
}
</script>

<template>
  <div
    v-if="attachments && attachments.length > 0"
    class="mt-1.5 flex flex-wrap justify-end gap-1.5"
  >
    <div
      v-for="(item, index) in attachments"
      :key="index"
      class="flex max-w-[240px] items-center gap-1 rounded-lg border border-border bg-accent px-2 py-1 text-xs"
      :class="{
        'cursor-pointer hover:border-primary hover:text-primary': !!item.url,
      }"
      :title="item.name"
      @click="handleFileClick(item.url)"
    >
      <IconifyIcon
        :icon="getFileIcon(item.name)"
        class="size-3.5 flex-shrink-0"
      />
      <span class="truncate">{{ item.name }}</span>
    </div>
  </div>
</template>

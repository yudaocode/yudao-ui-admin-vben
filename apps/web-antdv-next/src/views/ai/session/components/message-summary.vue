<!-- AI 会话的上下文摘要卡：较早的对话整理成的摘要；默认折叠，展开、收起只影响显示 -->
<script lang="ts" setup>
import { ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

defineOptions({ name: 'AiSessionMessageSummary' });

defineProps<{
  text?: string; // 摘要正文
}>();

const expanded = ref(false); // 是否展开，默认折叠
</script>

<template>
  <div
    class="w-full overflow-hidden rounded-lg border border-solid border-border bg-accent/40"
  >
    <button
      type="button"
      class="flex w-full cursor-pointer items-center border-none bg-transparent px-3 py-2 text-[13px] text-foreground/80"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <IconifyIcon
        icon="lucide:chevron-right"
        class="mr-1.5 size-3 transition-transform duration-200"
        :class="{ 'rotate-90': expanded }"
      />
      <span>上下文摘要</span>
      <span class="ml-auto text-xs text-primary">
        {{ expanded ? '收起' : '展开' }}
      </span>
    </button>
    <div
      v-show="expanded"
      class="whitespace-pre-wrap break-words border-0 border-t border-solid border-border px-3 py-2.5 text-[13px] leading-[1.7] text-foreground/80"
      v-text="text"
    ></div>
  </div>
</template>

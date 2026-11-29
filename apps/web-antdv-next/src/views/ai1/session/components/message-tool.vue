<script lang="ts" setup>
import type { AiSessionMessageApi } from '#/api/ai1/session/message';

import { computed, ref, watch } from 'vue';

import { AiToolCallStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

/** AI 会话消息的工具调用：执行时展开，结束后自动收起一次，之后由用户点击切换 */
defineOptions({ name: 'AiSessionMessageTool' });

const props = defineProps<{
  toolCall: AiSessionMessageApi.SessionMessageToolCall; // 工具调用
}>();

const expanded = ref(props.toolCall.status === AiToolCallStatusEnum.RUNNING); // 是否展开入参与结果；历史消息默认收起

/** 执行结束时，自动收起一次 */
watch(
  () => props.toolCall.status,
  (_, oldStatus) => {
    if (oldStatus === AiToolCallStatusEnum.RUNNING) {
      expanded.value = false;
    }
  },
);

/** 状态展示：成功时不展示 */
const statusInfo = computed(() => {
  switch (props.toolCall.status) {
    case AiToolCallStatusEnum.FAILED: {
      return { label: '失败', class: 'text-destructive' };
    }
    case AiToolCallStatusEnum.RUNNING: {
      return { label: '执行中', class: 'text-primary' };
    }
    case AiToolCallStatusEnum.SUCCESS: {
      return undefined;
    }
    default: {
      return { label: '结果未知', class: 'text-warning' };
    }
  }
});

/** 入参文本 */
const inputText = computed(() =>
  JSON.stringify(props.toolCall.input ?? {}, null, 2),
);

/** 耗时文本 */
const costText = computed(() => {
  const { startTime, endTime } = props.toolCall;
  if (!startTime || !endTime) {
    return '';
  }
  return `${((endTime - startTime) / 1000).toFixed(2)} s`;
});
</script>

<template>
  <div>
    <button
      type="button"
      class="session-process-toggle"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <IconifyIcon
        icon="lucide:chevron-right"
        class="mr-1 size-3 flex-shrink-0 transition-transform duration-200"
        :class="{ 'rotate-90': expanded }"
      />
      <span class="truncate">{{ toolCall.title || toolCall.name }}</span>
      <!-- 成功时只给耗时，其它状态给出文案 -->
      <span
        v-if="statusInfo"
        class="ml-1.5 flex-shrink-0"
        :class="statusInfo.class"
      >
        {{ statusInfo.label }}
      </span>
      <span v-else-if="costText" class="ml-1.5 flex-shrink-0">
        {{ costText }}
      </span>
    </button>
    <!-- 入参与结果 -->
    <div v-show="expanded" class="session-process-detail">
      <div class="mb-1">
        工具 {{ toolCall.name
        }}<template v-if="costText"> · 耗时 {{ costText }}</template>
      </div>
      <div class="mb-1">入参</div>
      <pre class="tool-pre">{{ inputText }}</pre>
      <template v-if="toolCall.output">
        <div class="mb-1 mt-2">结果</div>
        <pre class="tool-pre">{{ toolCall.output }}</pre>
      </template>
      <template v-if="toolCall.error">
        <div class="mb-1 mt-2 text-destructive">错误</div>
        <pre class="tool-pre text-destructive">{{ toolCall.error }}</pre>
      </template>
    </div>
  </div>
</template>

<style scoped>
.tool-pre {
  max-height: 240px;
  padding: 6px 8px;
  margin: 0;
  overflow: auto;
  font-size: 12px;
  line-height: 1.6;
  word-break: break-all;
  white-space: pre-wrap;
  background: hsl(var(--accent));
  border-radius: 4px;
}
</style>

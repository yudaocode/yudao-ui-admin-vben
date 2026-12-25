<script lang="ts" setup>
import type { SessionMessageToolCall } from '#/api/ai/session/message';

import { computed, inject, ref, watch } from 'vue';

import { AiToolCallStatusEnum, AiToolConfirmStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { formatMsDuration } from '@vben/utils';

import { ElButton } from 'element-plus';

import { AI_SHOW_TOOL_PROCESS_KEY } from '#/views/ai/utils';

/**
 * AI 会话消息的工具调用：执行时展开，结束后自动收起一次，之后由用户点击切换；Agent 关闭「展示工具调用」时只展示标题行。
 * 调用前需要用户确认的工具，等待确认时展示确认卡（工具名、入参、允许 / 拒绝），入参始终展示；本轮回复随即结束，确认后另起续接
 */
defineOptions({ name: 'AiSessionMessageTool' });

const props = defineProps<{
  confirmable?: boolean; // 待确认时是否可以在这里允许、拒绝；否则只提示等待
  confirmExpired?: boolean; // 确认是否已失效：所在回复已停止、失败，或之后已有新消息
  confirming?: boolean; // 确认是否正在提交
  toolCall: SessionMessageToolCall; // 工具调用
}>();

const emit = defineEmits<{
  confirm: [approved: boolean]; // 允许、拒绝
}>();

const pending = computed(
  () =>
    props.toolCall.status === AiToolCallStatusEnum.RUNNING &&
    props.toolCall.confirmStatus === AiToolConfirmStatusEnum.WAITING,
); // 是否待确认：还没有决定
const waiting = computed(() => pending.value && !props.confirmExpired); // 是否在等待用户确认：待确认，且没有失效

const showProcess = inject(AI_SHOW_TOOL_PROCESS_KEY, ref(true)); // 是否展示入参与结果，由会话页按 Agent 的设置注入
const expanded = ref(
  showProcess.value &&
    props.toolCall.status === AiToolCallStatusEnum.RUNNING &&
    !pending.value,
); // 是否展开入参与结果；历史消息、已失效的确认默认收起

/** 执行结束时，自动收起一次 */
watch(
  () => props.toolCall.status,
  (_, oldStatus) => {
    if (oldStatus === AiToolCallStatusEnum.RUNNING) {
      expanded.value = false;
    }
  },
);

/** 切换入参与结果的展开；不展示过程时不展开 */
function toggleExpanded() {
  expanded.value = showProcess.value && !expanded.value;
}

const statusInfo = computed(() => {
  if (pending.value) {
    return {
      label: '已失效',
      class: 'text-muted-foreground',
    };
  }
  // 发起确认的分块只记录决定：允许后的执行过程在续接的回复里
  if (
    props.toolCall.ask?.confirm &&
    props.toolCall.confirmStatus === AiToolConfirmStatusEnum.APPROVED
  ) {
    return {
      label: '已允许',
      class: 'text-success',
    };
  }
  switch (props.toolCall.confirmStatus) {
    case AiToolConfirmStatusEnum.CANCELED: {
      return {
        label: '未执行',
        class: 'text-muted-foreground',
      };
    }
    case AiToolConfirmStatusEnum.EXPIRED: {
      return {
        label: '已失效',
        class: 'text-muted-foreground',
      };
    }
    case AiToolConfirmStatusEnum.REJECTED: {
      return {
        label: '已拒绝',
        class: 'text-warning',
      };
    }
  }
  switch (props.toolCall.status) {
    case AiToolCallStatusEnum.FAILED: {
      return {
        label: '失败',
        class: 'text-destructive',
      };
    }
    case AiToolCallStatusEnum.RUNNING: {
      return {
        label: '执行中',
        class: 'text-primary',
      };
    }
    case AiToolCallStatusEnum.SUCCESS: {
      return undefined;
    }
    default: {
      return {
        label: '结果未知',
        class: 'text-warning',
      };
    }
  }
}); // 成功时不展示；未执行的（用户拒绝、未确认就发新消息、等待确认时停止）给出原因

const inputText = computed(() =>
  JSON.stringify(props.toolCall.input ?? {}, null, 2),
);

const costText = computed(() => {
  const { startTime, endTime } = props.toolCall;
  if (!startTime || !endTime) {
    return '';
  }
  return formatMsDuration(endTime - startTime);
});

const detailTitle = computed(() => {
  const texts = [`工具 ${props.toolCall.name}`];
  if (costText.value) {
    texts.push(`耗时 ${costText.value}`);
  }
  if (props.toolCall.confirmStatus === AiToolConfirmStatusEnum.APPROVED) {
    texts.push('已由用户允许');
  }
  return texts.join(' · ');
}); // 入参与结果上方的说明：工具名、耗时、确认结果
</script>

<template>
  <!-- 待确认 -->
  <div
    v-if="waiting"
    class="session-tool-confirm my-1.5 rounded-lg px-3.5 py-3"
  >
    <div class="flex items-center gap-2">
      <IconifyIcon
        icon="lucide:triangle-alert"
        class="size-4 flex-shrink-0 text-warning"
      />
      <span class="text-sm font-semibold">工具调用待确认</span>
      <span class="ml-auto min-w-0 truncate text-xs text-muted-foreground">
        {{
          toolCall.title
            ? `${toolCall.title} · ${toolCall.name}`
            : toolCall.name
        }}
      </span>
    </div>
    <div class="mb-1.5 mt-2 text-[13px]">
      Agent 请求调用以下工具，允许后执行并继续回复：
    </div>
    <pre class="tool-pre">{{ inputText }}</pre>
    <div class="mt-2.5 flex items-center gap-2">
      <span class="mr-auto text-xs text-muted-foreground">
        {{ confirmable ? '等待你的确认…' : '等待确认…' }}
      </span>
      <template v-if="confirmable">
        <ElButton
          size="small"
          :disabled="confirming"
          @click="emit('confirm', false)"
        >
          拒绝
        </ElButton>
        <ElButton
          size="small"
          type="primary"
          :loading="confirming"
          @click="emit('confirm', true)"
        >
          允许
        </ElButton>
      </template>
    </div>
  </div>
  <div v-else>
    <button
      type="button"
      class="session-process-toggle"
      :aria-expanded="showProcess ? expanded : undefined"
      @click="toggleExpanded"
    >
      <IconifyIcon
        v-if="showProcess"
        icon="lucide:chevron-right"
        class="mr-1 size-3 flex-shrink-0 transition-transform duration-200"
        :class="{ 'rotate-90': expanded }"
      />
      <IconifyIcon
        v-else
        icon="lucide:wrench"
        class="mr-1 size-3 flex-shrink-0"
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
    <div v-if="showProcess" v-show="expanded" class="session-process-detail">
      <div class="mb-1">{{ detailTitle }}</div>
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
.session-tool-confirm {
  background: hsl(var(--warning) / 8%);
  border: 1px solid hsl(var(--warning) / 45%);
}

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

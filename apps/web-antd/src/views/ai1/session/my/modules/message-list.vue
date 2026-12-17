<script lang="ts" setup>
import type {
  SessionMessageAsk,
  SessionMessageAskAnswer,
  SessionMessagePart,
} from '#/api/ai1/session/message';
import type { AiSessionMessageItem } from '#/views/ai1/utils';

import { computed, nextTick, ref } from 'vue';

import {
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum,
  AiSessionSourceTypeEnum,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { formatDateTime } from '@vben/utils';

import { useClipboard } from '@vueuse/core';
import { Button, message } from 'ant-design-vue';

import {
  formatTokenCount,
  getSessionKnowledgeLabel,
  getSessionMessageText,
  getSessionWebPages,
  isSessionSummaryMessage,
  isSessionUserMessage,
} from '#/views/ai1/utils';

import {
  SessionMessageFiles,
  SessionMessageParts,
  SessionMessageSummary,
} from '../../components';

/** AI 会话消息列表 */
defineOptions({ name: 'AiSessionMessageList' });

const props = defineProps<{
  answeringMessageId?: number; // 当前会话正在提交回答的助手消息编号：提交期间不可重新生成、编辑
  confirmingTool?: { messageId: number; partId: string }; // 正在提交确认的工具调用
  list: AiSessionMessageItem[]; // 消息列表
  sourceMessage?: AiSessionMessageItem; // 来源栏正在查看的消息
  sourceType?: string; // 来源栏正在查看的来源类型，参见 AiSessionSourceTypeEnum
  streaming?: boolean; // 是否正在接收，接收中不显示重新生成、编辑
  toolConfirmable?: boolean; // 待确认的工具调用是否可以在这里允许、拒绝：只有【我的】会话可以
}>();

const emit = defineEmits<{
  answer: [
    message: AiSessionMessageItem,
    ask: SessionMessageAsk,
    answers: SessionMessageAskAnswer[],
  ]; // 回答提问
  confirmTool: [
    message: AiSessionMessageItem,
    part: SessionMessagePart,
    approved: boolean,
  ]; // 允许、拒绝待确认的工具调用
  editResend: [message: AiSessionMessageItem]; // 编辑后重发
  regenerate: [message: AiSessionMessageItem]; // 重新生成
  toggleSource: [message: AiSessionMessageItem, type: string]; // 打开、收起来源栏
}>();

const { copy } = useClipboard();

const lastMessage = computed(() =>
  props.list.findLast((item) => !isSessionSummaryMessage(item)),
); // 最新一条普通消息：上下文摘要排在本轮回复之后，不算最新一条

/** 复制正文：不含思考、工具 */
async function handleCopy(item: AiSessionMessageItem) {
  await copy(getSessionMessageText(item));
  message.success('已复制');
}

/** 去重后的网页数量 */
function getWebPageCount(item: AiSessionMessageItem) {
  return getSessionWebPages(item.webSearchPages).length;
}

/**
 * 该条回复的来源是否可以展示：本轮已结束，且终态已确认
 *
 * 生成中（含断线后服务端仍在生成）不展示；正在接收的那一条（最新一条）即使已收到引用、终态，也要等接收和回读结束。
 * 之前已结束的回复不受后续轮次影响
 */
function isSourceReady(item: AiSessionMessageItem) {
  if (item.status === AiSessionMessageStatusEnum.GENERATING) {
    return false;
  }
  return !(props.streaming && lastMessage.value?.id === item.id);
}

/** 来源栏是否正在查看该消息的这类来源 */
function isActiveSource(item: AiSessionMessageItem, type: string) {
  return props.sourceMessage?.id === item.id && props.sourceType === type;
}

/** 最新一条已结束（非生成中）的助手消息可重新生成；正在提交回答时不可 */
function canRegenerate(item: AiSessionMessageItem) {
  if (
    props.streaming ||
    props.answeringMessageId ||
    item.role !== AiSessionMessageRoleEnum.ASSISTANT ||
    item.id < 0
  ) {
    return false;
  }
  if (item.status === AiSessionMessageStatusEnum.GENERATING) {
    return false;
  }
  return lastMessage.value?.id === item.id;
}

/** 提问可以回答：最新一条、已成功结束的助手回复，且不在接收中；已停止、失败的回复不能回答 */
function canAnswer(item: AiSessionMessageItem) {
  return (
    !props.streaming &&
    item.id > 0 &&
    item.status === AiSessionMessageStatusEnum.SUCCESS &&
    lastMessage.value?.id === item.id
  );
}

/** 提问已失效：所在回复已停止、失败，或之后已有新消息；生成中的不算 */
function isAskExpired(item: AiSessionMessageItem) {
  return (
    item.status !== AiSessionMessageStatusEnum.GENERATING &&
    (item.status !== AiSessionMessageStatusEnum.SUCCESS ||
      lastMessage.value?.id !== item.id)
  );
}

/** 最新一条用户消息可编辑后重发；正在提交回答时不可 */
function canEdit(item: AiSessionMessageItem) {
  if (
    props.streaming ||
    props.answeringMessageId ||
    !isSessionUserMessage(item)
  ) {
    return false;
  }
  const lastUser = props.list.findLast((row) => isSessionUserMessage(row));
  return lastUser?.id === item.id;
}

const scrollRef = ref<HTMLElement>();
const nearBottom = ref(true);

/** 助手消息是否已有可见内容 */
function hasVisiblePart(item: AiSessionMessageItem) {
  return item.parts?.some(
    (part) => part.type === AiSessionMessagePartTypeEnum.TOOL || !!part.text,
  );
}

/** 滚动时，计算是否贴近底部 */
function handleScroll() {
  const el = scrollRef.value;
  if (!el) {
    return;
  }
  nearBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
}

/** 平滑滚动到底部：每帧按最新高度计算，滚动期间内容增长（如续传重放）也能到底 */
function smoothScrollToBottom(el: HTMLElement) {
  const startTop = el.scrollTop;
  if (el.scrollHeight - el.clientHeight - startTop <= 0) {
    return;
  }
  const duration = 260;
  const startTime = performance.now();
  const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3;
  const tick = (now: number) => {
    const progress = Math.min((now - startTime) / duration, 1);
    const distance = el.scrollHeight - el.clientHeight - startTop;
    el.scrollTop = startTop + distance * easeOutCubic(progress);
    if (progress < 1) {
      requestAnimationFrame(tick);
    }
  };
  requestAnimationFrame(tick);
}

/** 滚动到底部：force 为 true 时强制吸底，否则仅在贴近底部时吸底 */
async function scrollToBottom(force = false) {
  await nextTick();
  const el = scrollRef.value;
  if (!el || (!force && !nearBottom.value)) {
    return;
  }
  if (force) {
    smoothScrollToBottom(el);
  } else {
    el.scrollTop = el.scrollHeight;
  }
  nearBottom.value = true;
}

defineExpose({ scrollToBottom });
</script>

<template>
  <div class="relative h-full">
    <div
      ref="scrollRef"
      class="session-scroll box-border h-full overflow-y-auto overflow-x-hidden px-5 pb-3 pt-6"
      @scroll="handleScroll"
    >
      <!-- 阅读列：与输入框同宽、同轴 -->
      <div class="mx-auto max-w-[760px]">
        <div
          v-for="item in list"
          :key="item.id"
          class="session-message mb-1 flex flex-col"
          :class="{ 'items-end': isSessionUserMessage(item) }"
        >
          <!-- 上下文摘要：折叠卡，按真实的消息顺序排在触发它的那一轮回复之后 -->
          <SessionMessageSummary
            v-if="isSessionSummaryMessage(item)"
            class="my-2"
            :text="getSessionMessageText(item)"
          />
          <!-- 用户消息：右侧气泡，附件在气泡下方 -->
          <template v-else-if="isSessionUserMessage(item)">
            <div
              class="max-w-[85%] whitespace-pre-wrap break-words rounded-xl bg-primary/10 px-3.5 py-2 text-sm leading-[1.7]"
              v-text="getSessionMessageText(item)"
            ></div>
            <SessionMessageFiles :attachments="item.attachments" />
          </template>
          <!-- 助手消息：占满阅读列，依次是过程与正文、引用、状态提示 -->
          <template v-else>
            <!-- 片段：思考、工具、正文 -->
            <SessionMessageParts
              :parts="item.parts"
              :generating="
                item.status === AiSessionMessageStatusEnum.GENERATING
              "
              :answerable="canAnswer(item)"
              :ask-expired="isAskExpired(item)"
              :submitting="answeringMessageId === item.id"
              :tool-confirmable="toolConfirmable"
              :confirming-part-id="
                confirmingTool?.messageId === item.id
                  ? confirmingTool.partId
                  : undefined
              "
              @answer="(ask, answers) => emit('answer', item, ask, answers)"
              @confirm-tool="
                (part, approved) => emit('confirmTool', item, part, approved)
              "
            />
            <!-- 等待首个片段 -->
            <div
              v-if="
                !hasVisiblePart(item) &&
                item.status === AiSessionMessageStatusEnum.GENERATING &&
                !item.interrupted
              "
              class="flex items-center text-[13px] leading-[1.7] text-muted-foreground"
            >
              {{ item.compacting ? '正在整理上下文' : '思考中' }}
              <span class="ml-1 inline-flex items-end gap-0.5">
                <span
                  v-for="dot in 3"
                  :key="dot"
                  class="ai-session-dot"
                  :style="{ animationDelay: `${(dot - 1) * 0.2}s` }"
                ></span>
              </span>
            </div>
            <!-- 来源入口：网页、知识引用各一个，点击后在右侧来源栏查看；本轮回复结束并确认终态后才出现 -->
            <div
              v-if="
                isSourceReady(item) &&
                (getWebPageCount(item) > 0 ||
                  getSessionKnowledgeLabel(item.chunks))
              "
              class="mt-2.5 flex flex-wrap items-center gap-1.5"
            >
              <Button
                v-if="getWebPageCount(item) > 0"
                size="small"
                shape="round"
                class="flex items-center"
                :type="
                  isActiveSource(item, AiSessionSourceTypeEnum.WEB)
                    ? 'primary'
                    : 'default'
                "
                :ghost="isActiveSource(item, AiSessionSourceTypeEnum.WEB)"
                :aria-pressed="
                  isActiveSource(item, AiSessionSourceTypeEnum.WEB)
                "
                @click="emit('toggleSource', item, AiSessionSourceTypeEnum.WEB)"
              >
                <IconifyIcon icon="lucide:link" class="mr-1 size-3.5" />
                {{ getWebPageCount(item) }} 个网页
              </Button>
              <Button
                v-if="getSessionKnowledgeLabel(item.chunks)"
                size="small"
                shape="round"
                class="flex items-center"
                :type="
                  isActiveSource(item, AiSessionSourceTypeEnum.KNOWLEDGE)
                    ? 'primary'
                    : 'default'
                "
                :ghost="isActiveSource(item, AiSessionSourceTypeEnum.KNOWLEDGE)"
                :aria-pressed="
                  isActiveSource(item, AiSessionSourceTypeEnum.KNOWLEDGE)
                "
                @click="
                  emit('toggleSource', item, AiSessionSourceTypeEnum.KNOWLEDGE)
                "
              >
                <IconifyIcon icon="lucide:library" class="mr-1 size-3.5" />
                {{ getSessionKnowledgeLabel(item.chunks) }}
              </Button>
            </div>
            <!-- 生成失败 -->
            <div
              v-if="item.status === AiSessionMessageStatusEnum.FAILED"
              class="session-message__notice is-danger"
            >
              <IconifyIcon
                icon="lucide:circle-alert"
                class="mr-1 size-3.5 flex-shrink-0"
              />
              {{ item.errorMessage || '生成失败，请稍后重试' }}
            </div>
            <!-- 已停止 -->
            <div
              v-else-if="item.status === AiSessionMessageStatusEnum.STOPPED"
              class="session-message__notice"
            >
              <IconifyIcon
                icon="lucide:info"
                class="mr-1 size-3.5 flex-shrink-0"
              />
              本条回复已被终止
            </div>
            <!-- 已中断 -->
            <div
              v-else-if="
                item.interrupted &&
                item.status === AiSessionMessageStatusEnum.GENERATING
              "
              class="session-message__notice"
            >
              <IconifyIcon
                icon="lucide:info"
                class="mr-1 size-3.5 flex-shrink-0"
              />
              已停止接收，服务端可能仍在生成，重新打开该会话可继续查看
            </div>
          </template>
          <!-- 次要信息：操作、时间、模型与用量；最新一条常驻，其余悬停或聚焦时出现 -->
          <div
            v-if="!isSessionSummaryMessage(item)"
            class="session-message__meta"
            :class="{
              'is-pinned':
                lastMessage?.id === item.id &&
                item.status !== AiSessionMessageStatusEnum.GENERATING,
              'flex-row-reverse': item.role === AiSessionMessageRoleEnum.USER,
            }"
          >
            <div class="flex items-center">
              <Button
                v-if="getSessionMessageText(item)"
                type="text"
                shape="circle"
                size="small"
                class="flex items-center justify-center"
                title="复制正文"
                aria-label="复制正文"
                @click="handleCopy(item)"
              >
                <IconifyIcon icon="lucide:copy" class="size-3.5" />
              </Button>
              <!-- 重新生成：仅最新一条已结束的助手回复；追加新一轮 -->
              <Button
                v-if="canRegenerate(item)"
                type="text"
                shape="circle"
                size="small"
                class="flex items-center justify-center"
                title="重新生成"
                aria-label="重新生成"
                @click="emit('regenerate', item)"
              >
                <IconifyIcon icon="lucide:refresh-cw" class="size-3.5" />
              </Button>
              <!-- 编辑后重发：仅最新一条用户消息；内容回填输入框，发送后追加新一轮 -->
              <Button
                v-if="canEdit(item)"
                type="text"
                shape="circle"
                size="small"
                class="flex items-center justify-center"
                title="编辑后重发"
                aria-label="编辑后重发"
                @click="emit('editResend', item)"
              >
                <IconifyIcon icon="lucide:square-pen" class="size-3.5" />
              </Button>
            </div>
            <span>{{ formatDateTime(item.createTime) }}</span>
            <template v-if="item.role === AiSessionMessageRoleEnum.ASSISTANT">
              <span v-if="item.model">{{ item.model }}</span>
              <span v-if="item.totalTokens">
                输入 {{ formatTokenCount(item.inputTokens) }} · 输出
                {{ formatTokenCount(item.outputTokens) }} · 合计
                {{ formatTokenCount(item.totalTokens) }} Token
              </span>
            </template>
          </div>
        </div>
      </div>
    </div>
    <!-- 回到底部 -->
    <button
      v-if="!nearBottom"
      type="button"
      aria-label="回到底部"
      title="回到底部"
      class="absolute bottom-3 left-1/2 z-10 flex size-9 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-base shadow-md hover:border-primary hover:text-primary"
      @click="scrollToBottom(true)"
    >
      <IconifyIcon icon="lucide:arrow-down" class="size-4" />
    </button>
  </div>
</template>

<style scoped>
/* 滚动条两侧对称留位，阅读列与输入框保持同轴 */
.session-scroll {
  scrollbar-gutter: stable both-edges;
}

/* 状态提示：失败、已停止、已中断 */
.session-message__notice {
  display: flex;
  align-items: center;
  width: fit-content;
  max-width: 100%;
  padding: 4px 10px;
  margin-top: 8px;
  font-size: 12px;
  line-height: 1.6;
  color: hsl(var(--muted-foreground));
  background: hsl(var(--accent));
  border-radius: 6px;
}

.session-message__notice.is-danger {
  color: hsl(var(--destructive));
  background: hsl(var(--destructive) / 10%);
}

/* 次要信息：占位不跳动；最新一条常驻，其余悬停或键盘聚焦时出现，触屏设备常驻 */
.session-message__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 10px;
  align-items: center;
  min-height: 24px;
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.4;
  color: hsl(var(--muted-foreground));
  opacity: 0;
  transition: opacity 0.15s;
}

.session-message__meta.is-pinned,
.session-message:hover .session-message__meta,
.session-message:focus-within .session-message__meta {
  opacity: 1;
}

@media (hover: none) {
  .session-message__meta {
    opacity: 1;
  }
}

/* 思考中：省略号逐点跳动 */
.ai-session-dot {
  width: 3px;
  height: 3px;
  background: currentcolor;
  border-radius: 50%;
  animation: ai-session-dot 1.2s infinite ease-in-out;
}

@keyframes ai-session-dot {
  0%,
  60%,
  100% {
    opacity: 0.25;
    transform: translateY(0);
  }

  30% {
    opacity: 1;
    transform: translateY(-4px);
  }
}
</style>

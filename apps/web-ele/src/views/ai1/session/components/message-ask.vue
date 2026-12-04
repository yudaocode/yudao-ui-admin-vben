<script lang="ts" setup>
import type { AiSessionMessageApi } from '#/api/ai1/session/message';

import { computed, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElInput, ElTag } from 'element-plus';

/** AI 会话消息中 ask_question 的提问卡片：待回答时逐题选择、填写或跳过后一次提交；已回答、已失效时只读概览 */
defineOptions({ name: 'AiSessionMessageAsk' });

const props = defineProps<{
  answerable?: boolean; // 是否可以回答：所在回复已成功结束、是最新一条，且没有在接收
  ask: AiSessionMessageApi.SessionMessageAsk; // 提问
  expired?: boolean; // 是否已失效：所在回复已停止、失败，或之后已有新消息
  submitting?: boolean; // 是否正在提交
}>();

const emit = defineEmits<{
  submit: [answers: AiSessionMessageApi.SessionMessageAskAnswer[]]; // 提交回答：每题为回答或明确跳过
}>();

/** 单题草稿 */
interface AskDraft {
  options: string[]; // 选中的选项
  skipped: boolean; // 是否明确跳过
  text: string; // 自定义回答
}

/** 创建每题的草稿：选中的选项 + 自定义回答 + 是否明确跳过 */
function createDrafts(): AskDraft[] {
  return (props.ask.questions || []).map(() => ({
    options: [],
    text: '',
    skipped: false,
  }));
}

const drafts = ref<AskDraft[]>(createDrafts()); // 每题的草稿
const current = ref(0); // 当前显示的题目下标

/** 换成另一个提问（例如复用到其它会话的消息）：草稿只属于原提问，不带过去 */
watch(
  () => props.ask.toolCallId,
  () => {
    drafts.value = createDrafts();
    current.value = 0;
  },
);

const total = computed(() => props.ask.questions?.length || 0); // 题目数
const isLast = computed(() => current.value >= total.value - 1); // 是否最后一题
const answered = computed(
  () => !!props.ask.answers?.length || !!props.ask.continuationMessageId,
); // 是否已提交：回答非空，或已有续接消息（回答内容尚未同步）
const paged = computed(() => !answered.value && !props.expired); // 是否逐题显示：待回答且没有失效
const editable = computed(
  () => !answered.value && !!props.answerable && !props.submitting,
); // 是否可以编辑

/** 已提交的单题回答文本：跳过、没有回答时为空串 */
function getAnswerText(index: number) {
  const answer = props.ask.answers?.[index];
  return answer?.skipped
    ? ''
    : [...(answer?.options || []), ...(answer?.text ? [answer.text] : [])].join(
        '、',
      );
}

const answeredCount = computed(
  () =>
    props.ask.questions?.filter((_, index) => !!getAnswerText(index)).length ||
    0,
); // 已回答的题数：跳过的题不计

/** 单题是否已作答：选了选项或填了自定义回答 */
function isCompleted(index: number) {
  const draft = drafts.value[index];
  return !!draft && (draft.options.length > 0 || !!draft.text.trim());
}

/** 单题是否已处理：已作答或明确跳过 */
function isHandled(index: number) {
  return isCompleted(index) || !!drafts.value[index]?.skipped;
}

/** 是否选中 */
function isSelected(index: number, label: string) {
  return !!drafts.value[index]?.options.includes(label);
}

/** 选择选项：单选时替换，再次点击取消；多选时切换 */
function toggleOption(index: number, label: string, multiSelect: boolean) {
  const draft = drafts.value[index];
  if (!draft) {
    return;
  }
  draft.skipped = false;
  if (draft.options.includes(label)) {
    draft.options = draft.options.filter((item) => item !== label);
  } else {
    draft.options = multiSelect ? [...draft.options, label] : [label];
  }
}

/** 提交回答：仍有未处理的题目时，翻到第一道 */
function handleSubmit() {
  if (!editable.value) {
    return;
  }
  const unhandled = drafts.value.findIndex((_, index) => !isHandled(index));
  if (unhandled !== -1) {
    current.value = unhandled;
    return;
  }
  emit(
    'submit',
    drafts.value.map((draft) =>
      draft.skipped
        ? { skipped: true }
        : {
            options: draft.options.length > 0 ? [...draft.options] : undefined,
            text: draft.text.trim() || undefined,
          },
    ),
  );
}

/** 跳过当前题：只标记、清空本题草稿，不提交；不是最后一题时翻到下一题 */
function handleSkip() {
  if (!editable.value) {
    return;
  }
  drafts.value[current.value] = { options: [], text: '', skipped: true };
  if (!isLast.value) {
    current.value++;
  }
}
</script>

<template>
  <div class="my-1.5 rounded-lg border border-border bg-accent/40 px-3.5 py-3">
    <!-- 已回答：统计 -->
    <div
      v-if="ask.answers?.length"
      class="mb-2 text-xs text-muted-foreground"
    >
      提问 · {{ answeredCount }}/{{ total }} 已回答
    </div>
    <!-- 待回答时一次只显示一题（草稿都保留）；其它状态显示全部 -->
    <div
      v-for="(question, index) in ask.questions"
      v-show="!paged || index === current"
      :key="index"
      :class="{ 'mt-3.5': !paged && index > 0 }"
    >
      <div class="mb-2 flex items-start gap-1.5 text-sm leading-[1.6]">
        <ElTag v-if="question.header" type="info" class="flex-shrink-0">
          {{ question.header }}
        </ElTag>
        <span>{{ question.question }}</span>
        <span
          v-if="question.multiSelect"
          class="flex-shrink-0 text-xs text-muted-foreground"
        >
          （可多选）
        </span>
        <ElTag
          v-if="paged && drafts[index]?.skipped"
          type="info"
          class="flex-shrink-0"
        >
          已跳过
        </ElTag>
      </div>
      <!-- 已回答：按题序展示回答，跳过的题为未回答 -->
      <div
        v-if="answered && !getAnswerText(index)"
        class="flex items-center text-[13px] leading-[1.7] text-muted-foreground"
      >
        <IconifyIcon icon="lucide:minus-circle" class="mr-1 size-3.5" />
        {{ ask.answers?.length ? '未回答' : '回答已提交，详情待同步' }}
      </div>
      <div
        v-else-if="answered"
        class="text-[13px] leading-[1.7] text-foreground/80"
      >
        <IconifyIcon
          icon="lucide:check"
          class="mr-1 inline-block size-3.5 align-[-0.125em] text-success"
        />
        {{ getAnswerText(index) }}
      </div>
      <!-- 待回答：选项 + 自定义回答 -->
      <template v-else>
        <div class="flex flex-col gap-1.5">
          <button
            v-for="option in question.options"
            :key="option.label"
            type="button"
            class="flex w-full flex-col items-start gap-0.5 rounded-md border border-solid bg-card px-2.5 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-70"
            :class="
              isSelected(index, option.label)
                ? 'border-primary bg-primary/10'
                : 'border-border enabled:hover:border-primary/50'
            "
            :disabled="!editable"
            :aria-pressed="isSelected(index, option.label)"
            @click="toggleOption(index, option.label, !!question.multiSelect)"
          >
            <span class="text-[13px]">{{ option.label }}</span>
            <span
              v-if="option.description"
              class="text-xs leading-[1.6] text-muted-foreground"
            >
              {{ option.description }}
            </span>
          </button>
        </div>
        <ElInput
          v-if="drafts[index]"
          v-model="drafts[index].text"
          class="mt-1.5"
          size="small"
          :maxlength="1000"
          placeholder="其他：输入你的回答"
          :disabled="!editable"
          @input="drafts[index]!.skipped = false"
        />
      </template>
    </div>
    <!-- 已失效 -->
    <div
      v-if="!answered && expired"
      class="mt-3 text-right text-xs text-muted-foreground"
    >
      该提问已失效
    </div>
    <!-- 待回答：左侧翻题，右侧跳过、下一题、提交回答 -->
    <div v-else-if="paged" class="mt-3 flex items-center gap-2">
      <div v-if="total > 1" class="flex items-center gap-1">
        <ElButton
          size="small"
          text
          :disabled="current === 0"
          aria-label="上一题"
          @click="current--"
        >
          <IconifyIcon icon="lucide:arrow-left" class="size-3.5" />
        </ElButton>
        <span class="text-xs text-muted-foreground">
          {{ current + 1 }}/{{ total }}
        </span>
        <ElButton
          size="small"
          text
          :disabled="isLast"
          aria-label="下一题"
          @click="current++"
        >
          <IconifyIcon icon="lucide:arrow-right" class="size-3.5" />
        </ElButton>
      </div>
      <div class="ml-auto flex items-center gap-2">
        <!-- 禁用态加深：暗色主题下默认禁用样式与可用态区分不明显 -->
        <ElButton
          size="small"
          class="disabled:opacity-50"
          :disabled="!editable"
          @click="handleSkip"
        >
          跳过
        </ElButton>
        <ElButton
          v-if="!isLast"
          type="primary"
          size="small"
          :disabled="!editable || !isHandled(current)"
          @click="current++"
        >
          下一题
        </ElButton>
        <ElButton
          v-else
          type="primary"
          size="small"
          :loading="submitting"
          :disabled="!editable || !isHandled(current)"
          @click="handleSubmit"
        >
          提交回答
        </ElButton>
      </div>
    </div>
  </div>
</template>

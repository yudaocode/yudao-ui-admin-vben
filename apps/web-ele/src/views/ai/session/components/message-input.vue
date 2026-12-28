<!-- AI 会话的输入区：消息输入、会话模型、思考档位、联网搜索、附件、发送 / 停止 -->
<script lang="ts" setup>
import type { InputInstance } from 'element-plus';

import { computed, ref } from 'vue';

import { AiModelTypeEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElInput,
  ElOption,
  ElSelect,
  ElTag,
  ElTooltip,
} from 'element-plus';

import { ModelSelect } from '#/views/ai/model/components';
import { getReasoningLevelLabel } from '#/views/ai/utils';

import SessionFileUpload from './file-upload.vue';

defineOptions({ name: 'AiSessionMessageInput' });

const props = defineProps<{
  compacting?: boolean; // 是否正在整理上下文：仍可点停止，整理结束后才生效
  disabled?: boolean; // 是否禁用：没有可用的 Agent
  modelId?: number; // 会话模型，为空时使用 Agent 的默认模型
  reasoningLevels: string[]; // 生效模型可选的思考档位，为空时不展示
  remote?: boolean; // 是否为远端 A2A 的 Agent：不展示会话模型与附件（附件不会转发给远端）
  stopRequested?: boolean; // 是否已点击停止，等待服务端终态
  streaming?: boolean; // 是否正在接收：接收中展示停止按钮，不可发送
  webSearchEnabled?: boolean; // Agent 是否开启联网搜索
}>();

const emit = defineEmits<{
  send: []; // 发送
  stop: []; // 停止生成
  'update:modelId': [modelId?: number]; // 修改会话模型
}>();

const prompt = defineModel<string>({ required: true }); // 输入框内容
const attachmentUrls = defineModel<string[]>('attachmentUrls', {
  required: true,
}); // 本轮附件
const webSearch = defineModel<boolean>('webSearch', { required: true }); // 是否联网搜索
const reasoningLevel = defineModel<string>('reasoningLevel'); // 本轮思考档位

const inputRef = ref<InputInstance>();
const fileUploadRef = ref<InstanceType<typeof SessionFileUpload>>(); // 附件上传
const canSend = computed(
  () => !props.disabled && !props.streaming && !!prompt.value.trim(),
);

/** 提交：发送按钮与回车共用 */
function handleSubmit() {
  if (canSend.value) {
    emit('send');
  }
}

/** 输入框回车：Enter 提交，Shift+Enter 换行；输入法组词时的回车只用于上屏（Safari 上屏后的回车 keyCode 为 229） */
function handleEnter(event: Event | KeyboardEvent) {
  const keyboardEvent = event as KeyboardEvent;
  if (
    keyboardEvent.shiftKey ||
    keyboardEvent.isComposing ||
    keyboardEvent.keyCode === 229
  ) {
    return;
  }
  keyboardEvent.preventDefault();
  handleSubmit();
}

/** 修改会话模型：清空时恢复 Agent 默认模型 */
function handleModelChange(value?: number | string) {
  emit('update:modelId', value ? Number(value) : undefined);
}

defineExpose({
  focus: () => inputRef.value?.focus(), // 聚焦输入框
  uploading: computed(() => !!fileUploadRef.value?.uploading), // 附件是否上传中，上传中时不允许发送
});
</script>

<template>
  <form
    class="session-input mx-auto flex max-w-[760px] flex-col rounded-2xl border border-border bg-card px-3 pb-2 pt-2.5 shadow-sm transition-colors focus-within:border-primary/50"
    @submit.prevent="handleSubmit"
  >
    <ElInput
      ref="inputRef"
      v-model="prompt"
      type="textarea"
      resize="none"
      :autosize="{ minRows: 2, maxRows: 8 }"
      :disabled="disabled"
      placeholder="输入消息，Shift+Enter 换行"
      aria-label="消息输入框"
      class="session-input__textarea"
      @keydown.enter="handleEnter"
    />
    <div class="mt-1.5 flex items-center gap-2">
      <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        <!-- 远端 A2A 的 Agent：由对方运行，没有本地模型可选 -->
        <ElTag v-if="remote" type="success" round>远端 A2A 智能体</ElTag>
        <!-- 会话模型：为空时使用 Agent 的默认模型 -->
        <ModelSelect
          v-else
          :model-value="modelId"
          :type="AiModelTypeEnum.CHAT"
          clearable
          size="small"
          placeholder="Agent 默认模型"
          aria-label="会话模型"
          class="session-input__pill max-w-full !w-[180px]"
          :disabled="disabled || streaming"
          @update:model-value="handleModelChange"
        />
        <!-- 思考档位：模型配置了思考时可选 -->
        <ElSelect
          v-if="reasoningLevels.length > 0"
          v-model="reasoningLevel"
          size="small"
          placeholder="思考档位"
          aria-label="思考档位"
          class="session-input__pill !w-[118px]"
          :class="{ 'is-active': reasoningLevel !== 'off' }"
          :disabled="streaming"
        >
          <ElOption
            v-for="level in reasoningLevels"
            :key="level"
            :label="`思考 · ${getReasoningLevelLabel(level)}`"
            :value="level"
          />
        </ElSelect>
        <!-- 联网搜索：Agent 开启时才可用 -->
        <ElTooltip
          v-if="webSearchEnabled"
          :content="
            webSearch
              ? '已开启智能搜索，点击关闭'
              : '开启后，本次提问会联网搜索'
          "
          placement="top"
        >
          <ElButton
            round
            size="small"
            :type="webSearch ? 'primary' : 'default'"
            :plain="webSearch"
            :aria-pressed="webSearch"
            aria-label="智能搜索"
            @click="webSearch = !webSearch"
          >
            <IconifyIcon icon="lucide:compass" class="mr-1 size-3.5" />
            智能搜索
          </ElButton>
        </ElTooltip>
      </div>
      <!-- 右侧：附件、发送 / 停止 -->
      <div class="flex flex-shrink-0 items-center gap-1 self-end">
        <SessionFileUpload
          v-if="!remote"
          ref="fileUploadRef"
          v-model="attachmentUrls"
          :limit="5"
          :disabled="disabled || streaming"
        />
        <ElTooltip
          v-if="streaming"
          :content="
            stopRequested
              ? compacting
                ? '正在整理上下文，整理结束后停止'
                : '正在停止'
              : '停止生成，保留已生成的内容'
          "
          placement="top"
        >
          <ElButton
            type="primary"
            circle
            class="!ml-0"
            :loading="stopRequested"
            :aria-label="stopRequested ? '正在停止' : '停止生成'"
            @click="emit('stop')"
          >
            <span
              v-if="!stopRequested"
              class="block size-2.5 rounded-sm bg-current"
            ></span>
          </ElButton>
        </ElTooltip>
        <ElTooltip v-else content="发送（Enter）" placement="top">
          <ElButton
            type="primary"
            circle
            native-type="submit"
            class="!ml-0"
            aria-label="发送"
            :disabled="!canSend"
          >
            <IconifyIcon icon="lucide:arrow-up" class="size-4" />
          </ElButton>
        </ElTooltip>
      </div>
    </div>
  </form>
</template>

<style scoped>
/* 输入框：去掉边框，融入外层卡片 */
.session-input__textarea :deep(.el-textarea__inner) {
  padding: 0 2px;
  font-size: 14px;
  background: transparent;
  box-shadow: none !important;
}

/* 工具行胶囊：思考档位、模型 */
.session-input__pill :deep(.el-select__wrapper) {
  background: hsl(var(--accent));
  border-radius: 14px;
  box-shadow: none !important;
}

.session-input__pill.is-active :deep(.el-select__wrapper) {
  background: hsl(var(--primary) / 10%);
}

.session-input__pill.is-active :deep(.el-select__selected-item),
.session-input__pill.is-active :deep(.el-select__caret) {
  color: hsl(var(--primary));
}
</style>

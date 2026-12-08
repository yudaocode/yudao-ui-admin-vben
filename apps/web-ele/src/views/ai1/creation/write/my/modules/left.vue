<!-- AI 写作：左侧创作面板 -->
<script setup lang="ts">
import type { AiWriteGenerateReqVO } from '#/api/ai1/creation/write';
import type { AiModelRespVO } from '#/api/ai1/model';

import { computed, ref } from 'vue';

import {
  AI_WRITE_EXAMPLES,
  AI_WRITE_ORIGINAL_LABELS,
  AI_WRITE_PROMPT_LABELS,
  AI_WRITE_REWRITE_MODES,
  AI_WRITE_TRANSLATE_DOMAINS,
  AI_WRITE_XHS_STYLES,
  AiModelTypeEnum,
  AiWriteOptionEnum,
  AiWriteTypeEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElCard,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElSwitch,
} from 'element-plus';

import { ModelSelect } from '#/views/ai1/model/components';

import Tag from './tag.vue';

defineProps<{
  isWriting: boolean;
}>();

const emit = defineEmits<{
  (e: 'example', type: AiWriteTypeEnum): void;
  (e: 'reset'): void;
  (e: 'submit', params: AiWriteGenerateReqVO): void;
}>();

/** 写作表单：模型各场景共用，提交时再合并 */
type WriteFormData = Omit<
  AiWriteGenerateReqVO,
  'modelId' | 'originalContent' | 'prompt' | 'type'
> & {
  originalContent: string;
  prompt: string;
  type: AiWriteTypeEnum;
};

/** 场景选项：字典 ai1_write_type 中前端已支持（有示例）的场景 */
const sceneOptions = computed(() =>
  getNumberDictOptions(DICT_TYPE.AI_WRITE_TYPE).filter(
    (item) => item.value in AI_WRITE_EXAMPLES,
  ),
);
const sourceLanguageOptions = computed(() =>
  getNumberDictOptions(DICT_TYPE.AI_WRITE_LANGUAGE),
); // 含“自动”检测
const targetLanguageOptions = computed(() =>
  getNumberDictOptions(DICT_TYPE.AI_WRITE_LANGUAGE).filter(
    (item) => item.value !== AiWriteOptionEnum.AUTO,
  ),
);

/** 获得数字字典的选项 */
function getNumberDictOptions(dictType: string) {
  return getDictOptions(dictType, 'number').map((item) => ({
    label: item.label,
    value: item.value as number,
  }));
}

/** 字符串数组转选项 */
function toOptions(values: string[]) {
  return values.map((value) => ({ label: value, value }));
}

/** 场景的初始表单：字典选项默认“自动”，周报语气默认“专业” */
function initData(type: AiWriteTypeEnum): WriteFormData {
  const data: WriteFormData = {
    type,
    prompt: '',
    originalContent: '',
    length: AiWriteOptionEnum.AUTO,
    format: AiWriteOptionEnum.AUTO,
    tone:
      type === AiWriteTypeEnum.WEEKLY_REPORT
        ? AiWriteOptionEnum.TONE_PROFESSIONAL
        : AiWriteOptionEnum.AUTO,
    language: AiWriteOptionEnum.AUTO,
    sceneParams: {},
  };
  if (type === AiWriteTypeEnum.XIAOHONGSHU) {
    data.sceneParams = {
      audience: '',
      style: AI_WRITE_XHS_STYLES[0],
      emoji: true,
      tagCount: 5,
    };
  } else if (type === AiWriteTypeEnum.REWRITE) {
    data.sceneParams = { mode: AI_WRITE_REWRITE_MODES[0] };
  } else if (type === AiWriteTypeEnum.TRANSLATE) {
    data.sceneParams = {
      sourceLanguage: AiWriteOptionEnum.AUTO,
      targetLanguage: undefined,
      domain: AI_WRITE_TRANSLATE_DOMAINS[0],
      preserveFormat: true,
    };
  }
  return data;
}

const modelId = ref<number>(); // 模型：各场景共用
const formData = ref<WriteFormData>(initData(AiWriteTypeEnum.WRITING)); // 当前场景的表单
const sceneParams = computed(() => formData.value.sceneParams!); // 当前场景的场景参数
const recordFormData = {} as Record<AiWriteTypeEnum, WriteFormData>; // 切换场景时保留各场景已填的内容

/** 模型加载完成：未选择时选中第一个（列表与系统默认模型同排序，首个即系统默认） */
function handleModelLoaded(list: AiModelRespVO[]) {
  modelId.value ??= list[0]?.id;
}

/** 按场景显示的字段 */
const originalLabel = computed(
  () => AI_WRITE_ORIGINAL_LABELS[formData.value.type] || '',
);
const promptLabel = computed(() => AI_WRITE_PROMPT_LABELS[formData.value.type]);
const promptRequired = computed(() =>
  [
    AiWriteTypeEnum.GENERAL,
    AiWriteTypeEnum.REPLY,
    AiWriteTypeEnum.WRITING,
    AiWriteTypeEnum.XIAOHONGSHU,
  ].includes(formData.value.type),
);
const show = computed(() => {
  const type = formData.value.type;
  const article = [
    AiWriteTypeEnum.WRITING,
    AiWriteTypeEnum.REPLY,
    AiWriteTypeEnum.GENERAL,
  ];
  // 润色保持原文语言、翻译使用目标语言：都不显示“输出语言”和长度
  const withLanguage = new Set([
    ...article,
    AiWriteTypeEnum.WEEKLY_REPORT,
    AiWriteTypeEnum.XIAOHONGSHU,
  ]);
  return {
    format: article.includes(type),
    tone: type !== AiWriteTypeEnum.XIAOHONGSHU,
    language: withLanguage.has(type),
    length: withLanguage.has(type),
  };
});

/** 切换场景 */
function switchScene(type: number) {
  if (type === formData.value.type) {
    return;
  }
  recordFormData[formData.value.type] = formData.value;
  formData.value =
    recordFormData[type as AiWriteTypeEnum] ||
    initData(type as AiWriteTypeEnum);
}

/** 示例：填入当前场景的示例表单 */
function example() {
  const type = formData.value.type;
  const {
    sceneParams: exampleParams,
    data: _data,
    ...form
  } = AI_WRITE_EXAMPLES[type];
  const init = initData(type);
  formData.value = {
    ...init,
    ...form,
    sceneParams: { ...init.sceneParams, ...exampleParams },
  };
  emit('example', type);
}

/** 重置当前场景 */
function reset() {
  formData.value = initData(formData.value.type);
  emit('reset');
}

/** 前端校验：与服务端规则一致，服务端还会再校验 */
function validate(): string | undefined {
  const { type, prompt, originalContent, sceneParams } = formData.value;
  if (originalLabel.value && !originalContent.trim()) {
    return `请输入${originalLabel.value}`;
  }
  if (promptRequired.value && !prompt.trim()) {
    return `请输入${promptLabel.value}`;
  }
  if (type === AiWriteTypeEnum.XIAOHONGSHU && !sceneParams?.audience?.trim()) {
    return '请输入目标受众';
  }
  if (type === AiWriteTypeEnum.TRANSLATE) {
    if (!sceneParams?.targetLanguage) {
      return '请选择目标语言';
    }
    if (sceneParams.targetLanguage === sceneParams.sourceLanguage) {
      return '目标语言不能与源语言相同';
    }
  }
  return undefined;
}

/** 提交写作：不相关的字段由服务端按场景丢弃 */
function handleSubmit() {
  const error = validate();
  if (error) {
    ElMessage.warning(error);
    return;
  }
  emit('submit', { ...formData.value, modelId: modelId.value! });
}
</script>

<template>
  <ElCard
    class="h-full w-full"
    :body-style="{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
    }"
  >
    <!-- 表单区域内部滚动，底部操作按钮固定可见 -->
    <div class="mb-3 flex items-center justify-between">
      <div class="text-base font-bold">AI 写作翻译</div>
      <ElButton type="primary" link @click="example">
        <IconifyIcon icon="lucide:circle-help" class="mr-1" />示例
      </ElButton>
    </div>
    <ElForm
      label-position="top"
      class="min-h-0 flex-1 overflow-y-auto"
      @submit.prevent
    >
      <ElFormItem label="场景">
        <Tag
          :model-value="formData.type"
          :tags="sceneOptions"
          @update:model-value="switchScene"
        />
      </ElFormItem>
      <ElFormItem label="模型" required>
        <ModelSelect
          v-model="modelId"
          :type="AiModelTypeEnum.CHAT"
          placeholder="请选择对话模型"
          class="w-full"
          @loaded="handleModelLoaded"
        />
      </ElFormItem>

      <!-- 原文类输入：回复、周报、润色 / 改写、文本翻译 -->
      <ElFormItem v-if="originalLabel" :label="originalLabel" required>
        <ElInput
          v-model="formData.originalContent"
          type="textarea"
          :rows="6"
          :placeholder="`请输入${originalLabel}`"
        />
        <div class="w-full text-right text-xs text-muted-foreground">
          {{ formData.originalContent.length }} 字
        </div>
      </ElFormItem>
      <!-- 主题 / 要求 / 补充说明 -->
      <ElFormItem :label="promptLabel" :required="promptRequired">
        <ElInput
          v-model="formData.prompt"
          type="textarea"
          :rows="promptRequired ? 5 : 3"
          :placeholder="promptRequired ? `请输入${promptLabel}` : '选填'"
        />
      </ElFormItem>

      <!-- 周报 -->
      <template v-if="formData.type === AiWriteTypeEnum.WEEKLY_REPORT">
        <ElFormItem label="周期">
          <ElInput
            v-model="sceneParams.period"
            :maxlength="50"
            placeholder="选填，如：本周"
          />
        </ElFormItem>
        <ElFormItem label="岗位 / 团队">
          <ElInput
            v-model="sceneParams.role"
            :maxlength="50"
            placeholder="选填"
          />
        </ElFormItem>
      </template>
      <!-- 小红书 -->
      <template v-if="formData.type === AiWriteTypeEnum.XIAOHONGSHU">
        <ElFormItem label="目标受众" required>
          <ElInput
            v-model="sceneParams.audience"
            :maxlength="100"
            placeholder="如：刚入职的程序员"
          />
        </ElFormItem>
        <ElFormItem label="风格" required>
          <Tag
            v-model="sceneParams.style"
            :tags="toOptions(AI_WRITE_XHS_STYLES)"
          />
        </ElFormItem>
        <ElFormItem label="使用 emoji">
          <ElSwitch v-model="sceneParams.emoji" />
        </ElFormItem>
        <ElFormItem label="话题标签数">
          <ElInputNumber
            v-model="sceneParams.tagCount"
            :min="0"
            :max="10"
            :precision="0"
            :value-on-clear="5"
            controls-position="right"
            class="!w-full"
          />
        </ElFormItem>
      </template>
      <!-- 润色 / 改写 -->
      <ElFormItem
        v-if="formData.type === AiWriteTypeEnum.REWRITE"
        label="方式"
        required
      >
        <Tag
          v-model="sceneParams.mode"
          :tags="toOptions(AI_WRITE_REWRITE_MODES)"
        />
      </ElFormItem>
      <!-- 文本翻译：目标语言必选且不同于源语言；不使用“输出语言” -->
      <template v-if="formData.type === AiWriteTypeEnum.TRANSLATE">
        <ElFormItem label="源语言">
          <Tag
            v-model="sceneParams.sourceLanguage"
            :tags="sourceLanguageOptions"
          />
        </ElFormItem>
        <ElFormItem label="目标语言" required>
          <Tag
            v-model="sceneParams.targetLanguage"
            :tags="targetLanguageOptions"
          />
        </ElFormItem>
        <ElFormItem label="领域" required>
          <Tag
            v-model="sceneParams.domain"
            :tags="toOptions(AI_WRITE_TRANSLATE_DOMAINS)"
          />
        </ElFormItem>
        <ElFormItem label="保留格式（换行、列表、Markdown、代码、链接）">
          <ElSwitch v-model="sceneParams.preserveFormat" />
        </ElFormItem>
      </template>

      <!-- 字典项：按场景显示 -->
      <ElFormItem v-if="show.format" label="格式">
        <Tag
          v-model="formData.format"
          :tags="getNumberDictOptions(DICT_TYPE.AI_WRITE_FORMAT)"
        />
      </ElFormItem>
      <ElFormItem v-if="show.tone" label="语气">
        <Tag
          v-model="formData.tone"
          :tags="getNumberDictOptions(DICT_TYPE.AI_WRITE_TONE)"
        />
      </ElFormItem>
      <ElFormItem v-if="show.language" label="输出语言">
        <Tag
          v-model="formData.language"
          :tags="getNumberDictOptions(DICT_TYPE.AI_WRITE_LANGUAGE)"
        />
      </ElFormItem>
      <ElFormItem v-if="show.length" label="长度">
        <Tag
          v-model="formData.length"
          :tags="getNumberDictOptions(DICT_TYPE.AI_WRITE_LENGTH)"
        />
      </ElFormItem>
    </ElForm>
    <div class="mt-3 flex flex-shrink-0 gap-3">
      <ElButton class="flex-1" :disabled="isWriting" @click="reset">
        重置
      </ElButton>
      <ElButton
        class="flex-1"
        type="primary"
        :loading="isWriting"
        :disabled="!modelId"
        @click="handleSubmit"
      >
        生成
      </ElButton>
    </div>
  </ElCard>
</template>

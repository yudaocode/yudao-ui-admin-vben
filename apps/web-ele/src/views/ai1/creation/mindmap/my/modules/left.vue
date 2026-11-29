<!-- AI 思维导图：左侧创作面板 -->
<script setup lang="ts">
import type { AiMindmapApi } from '#/api/ai1/creation/mindmap';
import type { AiModelApi } from '#/api/ai1/model';

import { reactive, ref } from 'vue';

import { AiModelTypeEnum, MindMapContentExample } from '@vben/constants';

import {
  ElButton,
  ElCard,
  ElForm,
  ElFormItem,
  ElInput,
  ElTabPane,
  ElTabs,
} from 'element-plus';

import ModelSelect from '#/views/ai1/model/components/model-select.vue';

defineProps<{
  isGenerating: boolean; // 是否正在生成
}>();

const emits = defineEmits<{
  (e: 'submit', data: AiMindmapApi.AiMindMapGenerateReqVO): void; // AI 生成
  (e: 'directGenerate', content: string): void; // 直接渲染已有 Markdown
}>();

const activeTab = ref<'ai' | 'markdown'>('ai');
const formData = reactive({
  modelId: undefined as number | undefined,
  prompt: '',
});
const promptError = ref(''); // 需求输入框下方的错误
const markdown = ref(MindMapContentExample); // 已有 Markdown：首次进入为内置示例，只在当前页面内存

/** 模型加载完成：未选择时选中第一个（列表与系统默认模型同排序，首个即系统默认） */
function handleModelLoaded(list: AiModelApi.Model[]) {
  formData.modelId ??= list[0]?.id;
}

/** AI 生成：判空，不截断 */
function handleSubmit() {
  if (!formData.modelId) {
    return;
  }
  if (!formData.prompt.trim()) {
    promptError.value = '请输入你的需求';
    return;
  }
  promptError.value = '';
  emits('submit', { prompt: formData.prompt, modelId: formData.modelId });
}

/** 直接渲染 */
function handleDirectGenerate() {
  emits('directGenerate', markdown.value);
}

defineExpose({
  /** 设置“已有 Markdown”：AI 生成成功时回填 */
  setMarkdown(content: string) {
    markdown.value = content;
  },
});
</script>

<template>
  <ElCard
    class="h-full w-full"
    :body-style="{ height: '100%', overflowY: 'auto' }"
  >
    <div class="mb-4">
      <div class="text-base font-bold">思维导图创作中心</div>
      <div class="mt-1 text-xs text-muted-foreground">
        选择模型让 AI 生成导图，或粘贴已有 Markdown 直接渲染
      </div>
    </div>
    <ElTabs v-model="activeTab">
      <!-- AI 生成 -->
      <ElTabPane label="AI 生成" name="ai">
        <ElForm label-position="top" @submit.prevent>
          <ElFormItem label="模型" required>
            <ModelSelect
              v-model="formData.modelId"
              :type="AiModelTypeEnum.CHAT"
              placeholder="请选择对话模型"
              class="w-full"
              @loaded="handleModelLoaded"
            />
          </ElFormItem>
          <ElFormItem label="您的需求" required :error="promptError">
            <ElInput
              v-model="formData.prompt"
              type="textarea"
              :rows="8"
              placeholder="输入主题，或粘贴文章、会议纪要等长文，让 AI 帮你整理成思维导图"
              @input="promptError = ''"
            />
            <div class="w-full text-right text-xs text-muted-foreground">
              {{ formData.prompt.length }} 字
            </div>
          </ElFormItem>
          <ElButton
            class="!w-full"
            type="primary"
            :loading="isGenerating"
            :disabled="!formData.modelId"
            @click="handleSubmit"
          >
            智能生成思维导图
          </ElButton>
        </ElForm>
      </ElTabPane>
      <!-- 已有 Markdown -->
      <ElTabPane label="已有 Markdown" name="markdown">
        <ElForm label-position="top" @submit.prevent>
          <ElFormItem label="Markdown 内容">
            <ElInput
              v-model="markdown"
              type="textarea"
              :rows="14"
              placeholder="请输入 Markdown 内容"
            />
            <div class="w-full text-right text-xs text-muted-foreground">
              {{ markdown.length }} 字
            </div>
          </ElFormItem>
          <ElButton
            class="!w-full"
            type="primary"
            :disabled="isGenerating"
            @click="handleDirectGenerate"
          >
            直接生成
          </ElButton>
          <div class="mt-2 text-xs text-muted-foreground">
            只在本页面渲染，不调用模型、不保存记录
          </div>
        </ElForm>
      </ElTabPane>
    </ElTabs>
  </ElCard>
</template>

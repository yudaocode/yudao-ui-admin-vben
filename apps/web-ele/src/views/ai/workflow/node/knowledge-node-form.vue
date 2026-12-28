<!-- AI 工作流：知识检索节点配置；检索参数留空时使用知识库自身配置 -->
<script lang="ts" setup>
import { ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getStringDictOptions } from '@vben/hooks';

import {
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElSelect,
} from 'element-plus';

import { KnowledgeSelect } from '#/views/ai/knowledge/components';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowKnowledgeNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const emit = defineEmits<{
  resourceName: [id: number, name: string]; // 选择了知识库：用于画布的节点摘要
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const knowledgeSelectRef = ref<InstanceType<typeof KnowledgeSelect>>();

/** 选择知识库：回传名称 */
function handleKnowledgeChange(id: number) {
  const name = knowledgeSelectRef.value?.format(id);
  if (name) {
    emit('resourceName', id, name);
  }
}

/** 点击变量：追加到查询内容 */
function handleInsert(reference: string) {
  config.value.query = (config.value.query || '') + reference;
}

/** 检索模式清空后恢复为未配置，使用知识库配置 */
function handleRetrievalModeChange(value: any) {
  config.value.retrievalMode = value || undefined;
}
</script>

<template>
  <ElForm label-position="top">
    <ElFormItem label="知识库" required>
      <KnowledgeSelect
        ref="knowledgeSelectRef"
        v-model="config.knowledgeId"
        @change="handleKnowledgeChange"
      />
    </ElFormItem>
    <ElFormItem label="查询内容" required>
      <ElInput
        type="textarea"
        v-model="config.query"
        :rows="4"
        placeholder="例如：{{start.question}}"
      />
    </ElFormItem>
    <ElFormItem label="检索模式">
      <ElSelect
        :model-value="config.retrievalMode"
        class="w-full"
        placeholder="使用知识库配置"
        clearable
        :options="getStringDictOptions(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE)"
        @change="handleRetrievalModeChange"
      />
    </ElFormItem>
    <div class="flex gap-2">
      <ElFormItem label="返回数量 TopK" class="flex-1">
        <ElInputNumber
          controls-position="right"
          v-model="config.topK"
          class="!w-full"
          :min="1"
          :max="20"
          :precision="0"
          placeholder="知识库配置"
        />
      </ElFormItem>
      <ElFormItem label="相似度阈值" class="flex-1">
        <ElInputNumber
          controls-position="right"
          v-model="config.similarityThreshold"
          class="!w-full"
          :min="0"
          :max="1"
          :step="0.05"
          :precision="2"
          placeholder="知识库配置"
        />
      </ElFormItem>
    </div>
    <div class="flex gap-2">
      <ElFormItem label="超时（秒）" class="flex-1">
        <ElInputNumber
          controls-position="right"
          v-model="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="60"
          :precision="0"
          placeholder="默认 30"
        />
      </ElFormItem>
      <ElFormItem label="失败重试次数" class="flex-1">
        <ElInputNumber
          controls-position="right"
          v-model="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          placeholder="默认 0"
        />
      </ElFormItem>
    </div>
    <div class="text-muted-foreground text-xs">
      输出：
      <code v-pre>{{ 节点编号.text }}</code>
      （命中片段拼接）、
      <code v-pre>{{ 节点编号.chunks }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>

<!-- AI 工作流：知识检索节点配置；检索参数留空时使用知识库自身配置 -->
<script lang="ts" setup>
import type { AiKnowledgeRespVO } from '#/api/ai/knowledge';

import { onMounted, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getStringDictOptions } from '@vben/hooks';

import { Form, Input, InputNumber, Select } from 'ant-design-vue';

import { getSimpleKnowledgeList } from '#/api/ai/knowledge';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowKnowledgeNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const knowledges = ref<AiKnowledgeRespVO[]>([]);
const knowledgeLoading = ref(false);

/** 点击变量：追加到查询内容 */
function handleInsert(reference: string) {
  config.value.query = (config.value.query || '') + reference;
}

/** 检索模式清空后恢复为未配置，使用知识库配置 */
function handleRetrievalModeChange(value: any) {
  config.value.retrievalMode = value ?? undefined;
}

/** 初始化 */
onMounted(async () => {
  knowledgeLoading.value = true;
  try {
    knowledges.value = await getSimpleKnowledgeList();
  } finally {
    knowledgeLoading.value = false;
  }
});
</script>

<template>
  <Form layout="vertical">
    <Form.Item label="知识库" required>
      <Select
        v-model:value="config.knowledgeId"
        class="w-full"
        placeholder="请选择知识库"
        show-search
        option-filter-prop="label"
        :loading="knowledgeLoading"
        :options="
          knowledges.map((item) => ({ label: item.name, value: item.id }))
        "
      />
    </Form.Item>
    <Form.Item label="查询内容" required>
      <Input.TextArea
        v-model:value="config.query"
        :rows="4"
        placeholder="例如：{{start.question}}"
      />
    </Form.Item>
    <Form.Item label="检索模式">
      <Select
        :value="config.retrievalMode"
        class="w-full"
        placeholder="使用知识库配置"
        allow-clear
        :options="getStringDictOptions(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE)"
        @change="handleRetrievalModeChange"
      />
    </Form.Item>
    <div class="flex gap-2">
      <Form.Item label="返回数量 TopK" class="flex-1">
        <InputNumber
          v-model:value="config.topK"
          class="!w-full"
          :min="1"
          :max="20"
          :precision="0"
          placeholder="知识库配置"
        />
      </Form.Item>
      <Form.Item label="相似度阈值" class="flex-1">
        <InputNumber
          v-model:value="config.similarityThreshold"
          class="!w-full"
          :min="0"
          :max="1"
          :step="0.05"
          :precision="2"
          placeholder="知识库配置"
        />
      </Form.Item>
    </div>
    <div class="flex gap-2">
      <Form.Item label="超时（秒）" class="flex-1">
        <InputNumber
          v-model:value="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="60"
          :precision="0"
          placeholder="默认 30"
        />
      </Form.Item>
      <Form.Item label="失败重试次数" class="flex-1">
        <InputNumber
          v-model:value="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          placeholder="默认 0"
        />
      </Form.Item>
    </div>
    <div class="text-muted-foreground text-xs">
      输出：
      <code v-pre>{{ 节点编号.text }}</code>
      （命中片段拼接）、
      <code v-pre>{{ 节点编号.chunks }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </Form>
</template>

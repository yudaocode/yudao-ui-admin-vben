<!-- AI 工作流：大模型节点配置 -->
<script lang="ts" setup>
import { ref } from 'vue';

import { AiModelTypeEnum } from '@vben/constants';

import { ElForm, ElFormItem, ElInput, ElInputNumber } from 'element-plus';

import { ModelSelect } from '#/views/ai/model/components';

import NodeReferenceTags from './node-reference-tags.vue';
import StructuredOutputField from './structured-output-field.vue';

defineOptions({ name: 'AiWorkflowLlmNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const emit = defineEmits<{
  resourceName: [id: number, name: string]; // 选择了模型：用于画布的节点摘要
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const modelSelectRef = ref<InstanceType<typeof ModelSelect>>();

const focusedField = ref<'systemPrompt' | 'userPrompt'>('userPrompt');

/** 选择模型：回传名称 */
function handleModelChange() {
  const name = modelSelectRef.value?.format(config.value.modelId);
  if (name) {
    emit('resourceName', config.value.modelId, name);
  }
}

/** 点击变量：追加到最近聚焦的提示词 */
function handleInsert(reference: string) {
  const field = focusedField.value;
  config.value[field] = (config.value[field] || '') + reference;
}
</script>

<template>
  <ElForm label-position="top">
    <ElFormItem label="对话模型" required>
      <ModelSelect
        ref="modelSelectRef"
        v-model="config.modelId"
        :type="AiModelTypeEnum.CHAT"
        placeholder="请选择对话模型"
        @change="handleModelChange"
      />
    </ElFormItem>
    <ElFormItem label="系统提示词">
      <ElInput
        type="textarea"
        v-model="config.systemPrompt"
        :rows="3"
        placeholder="可选，设定模型的角色与约束"
        @focus="focusedField = 'systemPrompt'"
      />
    </ElFormItem>
    <ElFormItem label="用户提示词" required>
      <ElInput
        type="textarea"
        v-model="config.userPrompt"
        :rows="6"
        placeholder="例如：请根据以下资料回答 {{start.question}}"
        @focus="focusedField = 'userPrompt'"
      />
    </ElFormItem>
    <div class="flex gap-2">
      <ElFormItem label="温度" class="flex-1">
        <ElInputNumber
          controls-position="right"
          v-model="config.temperature"
          class="!w-full"
          :min="0"
          :max="2"
          :step="0.1"
          :precision="1"
          placeholder="模型默认"
        />
      </ElFormItem>
      <ElFormItem label="最大输出 Token" class="flex-1">
        <ElInputNumber
          controls-position="right"
          v-model="config.maxTokens"
          class="!w-full"
          :min="1"
          :step="256"
          :precision="0"
          placeholder="模型默认"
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
          :max="300"
          :precision="0"
          placeholder="默认 120"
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
    <StructuredOutputField v-model:config="config" />
    <div class="text-muted-foreground text-xs">
      输出：
      <code v-pre>{{ 节点编号.text }}</code>
      （模型回复）、
      <code v-pre>{{ 节点编号.usage.totalTokens }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>

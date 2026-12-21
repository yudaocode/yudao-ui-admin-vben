<!-- AI 工作流：思维导图节点配置。复用思维导图创作的系统提示词，输出最多四级标题的 Markdown -->
<script lang="ts" setup>
import { ref } from 'vue';

import { AiModelTypeEnum, AiWorkflowNodeTypeEnum } from '@vben/constants';

import { ElForm, ElFormItem, ElInput, ElInputNumber } from 'element-plus';

import { ModelSelect } from '#/views/ai/model/components';
import { WORKFLOW_MEDIA_TIMEOUTS } from '#/views/ai/workflow/utils';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowMindMapNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const emit = defineEmits<{
  resourceName: [id: number, name: string]; // 选择了模型：用于画布的节点摘要
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const modelSelectRef = ref<InstanceType<typeof ModelSelect>>();

const timeout = WORKFLOW_MEDIA_TIMEOUTS[AiWorkflowNodeTypeEnum.MINDMAP]!;

/** 选择模型：回传名称 */
function handleModelChange() {
  const name = modelSelectRef.value?.format(config.value.modelId);
  if (name) {
    emit('resourceName', config.value.modelId, name);
  }
}

/** 点击变量：追加到主题 */
function handleInsert(reference: string) {
  config.value.prompt = (config.value.prompt || '') + reference;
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
    <ElFormItem label="主题" required>
      <ElInput
        type="textarea"
        v-model="config.prompt"
        :rows="6"
        placeholder="例如：把 {{llm_1.text}} 整理成思维导图"
      />
    </ElFormItem>
    <ElFormItem label="超时（秒）">
      <ElInputNumber
        controls-position="right"
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="timeout.max"
        :precision="0"
        :placeholder="`默认 ${timeout.default}`"
      />
    </ElFormItem>
    <div class="text-muted-foreground mb-2 text-xs leading-[18px]">
      复用思维导图：记录在「我的思维导图」，用量记入请求日志；失败不重试，停止、超时会取消生成
    </div>
    <div class="text-muted-foreground text-xs">
      输出：
      <code v-pre>{{ 节点编号.text }}</code>
      （Markdown）、
      <code v-pre>{{ 节点编号.mindMapId }}</code>
      、
      <code v-pre>{{ 节点编号.usage.totalTokens }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>

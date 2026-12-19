<!-- AI 工作流：内容模板节点配置 -->
<script lang="ts" setup>
import { ElInput } from 'element-plus';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowTemplateNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

/** 点击变量：追加到模板末尾 */
function handleInsert(reference: string) {
  config.value.template = (config.value.template || '') + reference;
}
</script>

<template>
  <div class="text-muted-foreground mb-2 text-[13px]">
    模板内容，输出字段为 output
  </div>
  <ElInput
    type="textarea"
    v-model="config.template"
    :rows="8"
    placeholder="例如：你好，{{start.name}}"
  />
  <NodeReferenceTags :references="references" @insert="handleInsert" />
</template>

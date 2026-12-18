<!-- AI 工作流：结束节点配置。工作流输出，值可引用前序节点 -->
<script lang="ts" setup>
import { ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElInput } from 'element-plus';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowEndNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const focusedIndex = ref(0); // 最近编辑的输出下标，点击变量时追加到该输出

/** 添加输出 */
function handleAdd() {
  if (!Array.isArray(config.value.outputs)) {
    config.value.outputs = [];
  }
  config.value.outputs.push({ name: '', value: '' });
}

/** 点击变量：追加到最近编辑的输出值 */
function handleInsert(reference: string) {
  const outputs = config.value.outputs || [];
  const output = outputs[focusedIndex.value] || outputs[0];
  if (output) {
    output.value = (output.value || '') + reference;
  }
}
</script>

<template>
  <div class="text-muted-foreground mb-2 text-[13px]">
    工作流输出，值可引用前序节点
  </div>
  <div
    v-for="(item, index) in config.outputs"
    :key="index"
    class="mb-2 flex items-center gap-2"
  >
    <ElInput
      v-model="item.name"
      class="!w-[100px] shrink-0"
      placeholder="名称"
    />
    <ElInput
      v-model="item.value"
      placeholder="值"
      @focus="focusedIndex = index as number"
    />
    <ElButton type="danger" link @click="config.outputs.splice(index, 1)">
      <IconifyIcon icon="lucide:trash-2" />
    </ElButton>
  </div>
  <ElButton @click="handleAdd">添加输出</ElButton>
  <NodeReferenceTags :references="references" @insert="handleInsert" />
</template>

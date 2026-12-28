<!-- AI 工作流：可引用变量，点击插入到当前编辑的字段 -->
<script lang="ts" setup>
import { ElTag } from 'element-plus';

defineOptions({ name: 'AiWorkflowNodeReferenceTags' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const emit = defineEmits<{
  insert: [reference: string];
}>();
</script>

<template>
  <div v-if="references.length > 0" class="mt-3">
    <div class="text-muted-foreground mb-1.5 text-[13px]">
      可引用变量（点击插入到最近编辑的输入框）
    </div>
    <ElTag
      v-for="reference in references"
      :key="reference"
      class="mb-1.5 mr-1.5 cursor-pointer"
      @click="emit('insert', reference)"
    >
      {{ reference }}
    </ElTag>
  </div>
</template>

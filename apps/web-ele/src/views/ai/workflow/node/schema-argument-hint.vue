<!-- AI 工作流：工具的入参结构说明（MCP 调用、工具执行节点），来自工具的入参 JSON Schema -->
<script lang="ts" setup>
defineOptions({ name: 'AiWorkflowSchemaArgumentHint' });

defineProps<{
  schemaArguments: {
    description?: string;
    name: string;
    required: boolean;
    type?: string;
  }[];
}>();
</script>

<template>
  <div
    v-if="schemaArguments.length > 0"
    class="text-muted-foreground mt-1 w-full text-xs leading-[18px]"
  >
    <div v-for="item in schemaArguments" :key="item.name" class="truncate">
      <span :class="{ 'text-destructive': item.required }">
        {{ item.required ? '*' : '' }}{{ item.name }}
      </span>
      <span v-if="item.type">（{{ item.type }}）</span>
      <span v-if="item.description">：{{ item.description }}</span>
    </div>
  </div>
</template>

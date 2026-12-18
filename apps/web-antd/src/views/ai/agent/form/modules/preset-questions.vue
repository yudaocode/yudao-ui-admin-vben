<!-- AI Agent 预设问题：逐条编辑，最多 max 条 -->
<script lang="ts" setup>
import { IconifyIcon } from '@vben/icons';

import { Button, Input } from 'ant-design-vue';

defineOptions({ name: 'AiAgentPresetQuestions' });

withDefaults(defineProps<{ max?: number }>(), {
  max: 5,
});

const modelValue = defineModel<string[]>({ default: () => [] }); // 预设问题

/** 修改某一条 */
function handleChange(index: number, value: string) {
  const list = [...modelValue.value];
  list[index] = value;
  modelValue.value = list;
}

/** 删除某一条 */
function handleRemove(index: number) {
  modelValue.value = modelValue.value.filter((_, i) => i !== index);
}

/** 添加一条 */
function handleAdd() {
  modelValue.value = [...modelValue.value, ''];
}
</script>

<template>
  <div class="w-full">
    <div
      v-for="(question, index) in modelValue"
      :key="index"
      class="mb-2 flex items-center gap-2"
    >
      <Input
        :value="question"
        :maxlength="100"
        show-count
        placeholder="请输入预设问题"
        @update:value="(value: string) => handleChange(index, value)"
      />
      <Button type="link" danger @click="handleRemove(index)">
        <template #icon>
          <IconifyIcon icon="lucide:trash-2" />
        </template>
      </Button>
    </div>
    <Button
      size="small"
      :disabled="modelValue.length >= max"
      @click="handleAdd"
    >
      <template #icon>
        <IconifyIcon icon="lucide:plus" />
      </template>
      添加问题（最多 {{ max }} 条）
    </Button>
  </div>
</template>

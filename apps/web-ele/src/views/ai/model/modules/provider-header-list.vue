<!-- AI 模型供应商的请求 Header 编辑 -->
<script lang="ts" setup>
import type { ProviderHeaderRow } from '../data';

import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElInput } from 'element-plus';

defineOptions({ name: 'AiModelProviderHeaderList' });

const props = defineProps<{
  modelValue?: ProviderHeaderRow[];
}>();

const emit = defineEmits<{
  'update:modelValue': [value: ProviderHeaderRow[]];
}>();

const rows = computed(() => props.modelValue ?? []);

/** 同步 Header 行 */
function update(next: ProviderHeaderRow[]) {
  emit('update:modelValue', next);
}

/** 添加 Header */
function handleAdd() {
  update([...rows.value, { key: '', value: '' }]);
}

/** 移除 Header */
function handleRemove(index: number) {
  update(rows.value.filter((_, i) => i !== index));
}

/** 更新 Header 行 */
function handleChange(index: number, patch: Partial<ProviderHeaderRow>) {
  update(
    rows.value.map((item, i) => (i === index ? { ...item, ...patch } : item)),
  );
}
</script>

<template>
  <div class="w-full">
    <div
      v-for="(header, index) in rows"
      :key="index"
      class="mb-2 flex items-center gap-2"
    >
      <ElInput
        :model-value="header.key"
        class="!w-52"
        placeholder="Header 名称"
        @update:model-value="handleChange(index, { key: $event })"
      />
      <ElInput
        :model-value="header.value"
        placeholder="Header 值"
        @update:model-value="handleChange(index, { value: $event })"
      />
      <ElButton link type="danger" @click="handleRemove(index)">
        <IconifyIcon icon="lucide:trash-2" />
      </ElButton>
    </div>
    <ElButton @click="handleAdd">
      <IconifyIcon icon="lucide:plus" class="mr-1" />
      添加 Header
    </ElButton>
  </div>
</template>

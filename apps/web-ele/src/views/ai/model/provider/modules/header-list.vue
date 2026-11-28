<script lang="ts" setup>
import type { ProviderHeaderRow } from '../data';

import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElInput } from 'element-plus';

/** AI 模型供应商的请求 Header 编辑 */
defineOptions({ name: 'AiModelProviderHeaderList' });

const props = defineProps<{
  modelValue?: ProviderHeaderRow[];
}>();

const emit = defineEmits<{
  'update:modelValue': [value: ProviderHeaderRow[]];
}>();

const rows = computed(() => props.modelValue ?? []);

function update(next: ProviderHeaderRow[]) {
  emit('update:modelValue', next);
}

function handleAdd() {
  update([...rows.value, { key: '', value: '' }]);
}

function handleRemove(index: number) {
  update(rows.value.filter((_, i) => i !== index));
}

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
        placeholder="Header 值，可用 {session}"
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
    <div class="mt-1 text-xs leading-5 text-gray-500">
      值中可使用 {session} 占位符，发起请求时自动替换为当前会话编号，例如
      x-opencode-session: {session}
    </div>
  </div>
</template>

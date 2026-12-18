<!-- AI 模型供应商的请求 Header 编辑 -->
<script lang="ts" setup>
import type { ProviderHeaderRow } from '../data';

import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Button, Input } from 'ant-design-vue';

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
      <Input
        :value="header.key"
        class="!w-52"
        placeholder="Header 名称"
        @update:value="handleChange(index, { key: $event })"
      />
      <Input
        :value="header.value"
        placeholder="Header 值"
        @update:value="handleChange(index, { value: $event })"
      />
      <Button danger type="link" @click="handleRemove(index)">
        <IconifyIcon icon="lucide:trash-2" />
      </Button>
    </div>
    <Button @click="handleAdd">
      <IconifyIcon icon="lucide:plus" class="mr-1" />
      添加 Header
    </Button>
  </div>
</template>

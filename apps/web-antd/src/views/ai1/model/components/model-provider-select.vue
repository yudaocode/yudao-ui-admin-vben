<script lang="ts" setup>
import type { AiModelProviderApi } from '#/api/ai1/model/provider';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getModelProviderSimpleList } from '#/api/ai1/model/provider';

/** AI 模型供应商选择器 */
defineOptions({ name: 'AiModelProviderSelect', inheritAttrs: false });

withDefaults(defineProps<{ placeholder?: string }>(), {
  placeholder: '请选择模型供应商',
});

const modelValue = defineModel<number>(); // 选中的供应商编号

const list = ref<AiModelProviderApi.Provider[]>([]); // 模型供应商列表
const options = computed(() =>
  list.value.map((item) => ({ label: item.name, value: item.id! })),
);

/** 按名称过滤 */
function filterOption(input: string, option: any) {
  return String(option?.label ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

/** 加载模型供应商列表 */
onMounted(async () => {
  list.value = await getModelProviderSimpleList();
});
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :placeholder="placeholder"
    :options="options"
    :filter-option="filterOption"
    show-search
  />
</template>

<script lang="ts" setup>
import type { AiModelProviderApi } from '#/api/ai1/model/provider';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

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

/** 加载模型供应商列表 */
onMounted(async () => {
  list.value = await getModelProviderSimpleList();
});
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :placeholder="placeholder"
    filterable
  >
    <ElOption
      v-for="item in options"
      :key="item.value"
      :label="item.label"
      :value="item.value"
    />
  </ElSelect>
</template>

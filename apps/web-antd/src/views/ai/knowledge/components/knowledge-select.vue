<!-- AI 知识库选择器：当前用户可用的（本人的，或已公开且启用的） -->
<script lang="ts" setup>
import type { AiKnowledgeRespVO } from '#/api/ai/knowledge';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleKnowledgeList } from '#/api/ai/knowledge';

defineOptions({ name: 'AiKnowledgeSelect', inheritAttrs: false });

withDefaults(
  defineProps<{
    placeholder?: string;
  }>(),
  {
    placeholder: '请选择知识库',
  },
);

const modelValue = defineModel<number | number[]>(); // 选中的知识库编号

const loading = ref(false);
const list = ref<Pick<AiKnowledgeRespVO, 'id' | 'name'>[]>([]);
const options = computed(() =>
  list.value.map((item) => ({ label: item.name, value: item.id })),
);

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => list.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

/** 初始化 */
onMounted(async () => {
  loading.value = true;
  try {
    list.value = await getSimpleKnowledgeList();
  } finally {
    loading.value = false;
  }
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :loading="loading"
    :options="options"
    :placeholder="placeholder"
    class="w-full"
    show-search
    option-filter-prop="label"
  />
</template>

<script lang="ts" setup>
import type { PmsKnowledgeDocumentLabelRespVO } from '#/api/pms/kb/content/document/label';

import { onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getKnowledgeDocumentLabelList } from '#/api/pms/kb/content/document/label';

defineOptions({ name: 'PmsKnowledgeDocumentLabelSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number[];
    placeholder?: string;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: () => [],
    placeholder: '请选择标签',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number[]];
}>();

const loading = ref(false);
const labelList = ref<PmsKnowledgeDocumentLabelRespVO[]>([]);

/** 格式化选中值 */
function format(value?: number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue;
  return (ids ?? [])
    .map((id) => labelList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

/** 初始化 */
onMounted(async () => {
  loading.value = true;
  try {
    labelList.value = await getKnowledgeDocumentLabelList();
  } finally {
    loading.value = false;
  }
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    :allow-clear="allowClear"
    :disabled="disabled"
    :loading="loading"
    :options="
      labelList.map((label) => ({ label: label.name, value: label.id }))
    "
    :value="modelValue"
    class="w-full"
    max-tag-count="responsive"
    mode="multiple"
    :placeholder="placeholder"
    @update:value="(value: any) => emit('update:modelValue', value)"
  />
</template>

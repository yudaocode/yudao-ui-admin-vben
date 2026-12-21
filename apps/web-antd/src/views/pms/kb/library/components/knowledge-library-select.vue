<script lang="ts" setup>
import type { PmsKnowledgeLibraryRespVO } from '#/api/pms/kb/library';

import { onMounted, ref } from 'vue';

import { getAllPageItems } from '@vben/utils';

import { Select } from 'ant-design-vue';

import { getKnowledgeLibraryPage } from '#/api/pms/kb/library';

defineOptions({ name: 'PmsKnowledgeLibrarySelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    filterable?: boolean;
    modelValue?: number | number[];
    multiple?: boolean;
    placeholder?: string;
  }>(),
  {
    modelValue: undefined,
    multiple: false,
    disabled: false,
    clearable: true,
    filterable: true,
    placeholder: '请选择知识库',
  },
);

const emit = defineEmits<{
  change: [value: number | number[] | undefined];
  'update:modelValue': [value: number | number[] | undefined];
}>();

const loading = ref(false);
const libraryList = ref<PmsKnowledgeLibraryRespVO[]>([]); // 可访问的知识库列表

/** 处理选中值变化 */
function handleChange(value: any) {
  emit('update:modelValue', value);
  emit('change', value);
}

/** 加载可访问的知识库列表 */
async function getLibraryList() {
  loading.value = true;
  try {
    libraryList.value = await getAllPageItems<PmsKnowledgeLibraryRespVO>(
      (pageNo, pageSize) => getKnowledgeLibraryPage({ pageNo, pageSize }),
    );
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => libraryList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

/** 初始化 */
onMounted(getLibraryList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    :allow-clear="clearable"
    :disabled="disabled"
    :loading="loading"
    :max-tag-count="multiple ? 'responsive' : undefined"
    :mode="multiple ? 'multiple' : undefined"
    :options="
      libraryList.map((library) => ({ label: library.name, value: library.id }))
    "
    :placeholder="placeholder"
    :show-search="filterable"
    :value="modelValue"
    class="w-full"
    option-filter-prop="label"
    @change="handleChange"
  />
</template>

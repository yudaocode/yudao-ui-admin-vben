<script lang="ts" setup>
import type { OaNoteCategoryRespVO } from '#/api/oa/note/category';

import { onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleNoteCategoryList } from '#/api/oa/note/category';

defineOptions({ name: 'OaNoteCategorySelect' });

const props = withDefaults(
  defineProps<{
    categories?: OaNoteCategoryRespVO[];
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    categories: undefined,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择分类',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined];
}>();

const categoryList = ref<OaNoteCategoryRespVO[]>([]); // 分类列表
const loading = ref(false); // 分类加载中

/** 选中变化 */
function handleChange(value?: number) {
  emit('update:modelValue', value);
}

/** 查询分类列表 */
async function getCategoryList() {
  // 已有分类列表时直接复用，避免重复请求
  if (props.categories !== undefined) {
    return;
  }
  loading.value = true;
  try {
    categoryList.value = await getSimpleNoteCategoryList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return categoryList.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getCategoryList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    :disabled="disabled"
    :loading="loading"
    :placeholder="placeholder"
    clearable
    filterable
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="category in categories ?? categoryList"
      :key="category.id"
      :label="category.name"
      :value="category.id!"
    />
  </ElSelect>
</template>

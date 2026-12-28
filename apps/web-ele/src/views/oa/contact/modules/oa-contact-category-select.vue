<script lang="ts" setup>
import type { OaContactCategoryRespVO } from '#/api/oa/contact/category';

import { onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleContactCategoryList } from '#/api/oa/contact/category';

defineOptions({ name: 'OaContactCategorySelect' });

const modelValue = defineModel<number>();
const loading = ref(false);
const categoryList = ref<OaContactCategoryRespVO[]>([]);

/** 查询分类列表 */
async function getCategoryList() {
  loading.value = true;
  try {
    categoryList.value = await getSimpleContactCategoryList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return categoryList.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getCategoryList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :loading="loading"
    class="w-full"
    clearable
    filterable
    placeholder="请选择分类"
  >
    <ElOption
      v-for="category in categoryList"
      :key="category.id"
      :label="category.name"
      :value="category.id"
    />
  </ElSelect>
</template>

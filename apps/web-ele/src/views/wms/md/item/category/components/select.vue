<script lang="ts" setup>
import type { WmsItemCategoryRespVO } from '#/api/wms/md/item/category';

import { computed, onMounted, ref } from 'vue';

import { handleTree } from '@vben/utils';

import { ElTreeSelect } from 'element-plus';

import { getSimpleItemCategoryList } from '#/api/wms/md/item/category';

defineOptions({ name: 'WmsItemCategorySelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    clearable: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择商品分类',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined];
}>();

const categoryTree = ref<WmsItemCategoryRespVO[]>([]);

const selectValue = computed({
  get: () => props.modelValue,
  set: (value: number | undefined) => {
    emit('update:modelValue', value);
  },
});

/** 加载商品分类树 */
async function getCategoryTree() {
  const data = await getSimpleItemCategoryList();
  categoryTree.value = handleTree(data, 'id', 'parentId');
}

/** 初始化 */
onMounted(() => {
  getCategoryTree();
});
</script>

<template>
  <ElTreeSelect
    v-bind="$attrs"
    v-model="selectValue"
    :clearable="clearable"
    :data="categoryTree"
    :disabled="disabled"
    :placeholder="placeholder"
    :props="{ children: 'children', label: 'name' }"
    check-strictly
    class="w-full"
    default-expand-all
    filterable
    node-key="id"
  />
</template>

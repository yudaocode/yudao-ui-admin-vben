<!-- 商品分类选择组件 -->
<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { handleTree, traverseTreeValues } from '@vben/utils';

import { TreeSelect } from 'ant-design-vue';

import { getCategoryList } from '#/api/mall/product/category';

defineOptions({ name: 'ProductCategorySelect' });

const props = defineProps({
  modelValue: {
    type: [Number, Array<number>],
    default: undefined,
  }, // 选中的 ID
  multiple: {
    type: Boolean,
    default: false,
  }, // 是否多选
  parentId: {
    type: Number,
    default: undefined,
  }, // 上级品类的编号
});

const emit = defineEmits<{
  'update:modelValue': [val: number | number[]];
}>();

const categoryList = ref<any[]>([]); // 分类树

const selectCategoryId = computed({
  get: () => props.modelValue,
  set: (val: number | number[]) => {
    emit('update:modelValue', val);
  },
});

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue;
  const categories = traverseTreeValues(categoryList.value, (node) => node);
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => categories.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

/** 初始化 */
onMounted(async () => {
  const data = await getCategoryList({
    parentId: props.parentId,
  });
  categoryList.value = handleTree(data, 'id', 'parentId');
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>
<template>
  <TreeSelect
    v-model:value="selectCategoryId"
    :tree-data="categoryList"
    :field-names="{
      children: 'children',
      label: 'name',
      value: 'id',
    }"
    :multiple="multiple"
    :tree-checkable="multiple"
    class="w-full"
    placeholder="请选择商品分类"
    allow-clear
    tree-default-expand-all
  />
</template>

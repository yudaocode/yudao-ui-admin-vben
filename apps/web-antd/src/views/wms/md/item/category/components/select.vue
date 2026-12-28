<script lang="ts" setup>
import type { WmsItemCategoryRespVO } from '#/api/wms/md/item/category';

import { computed, onMounted, ref } from 'vue';

import { handleTree, traverseTreeValues } from '@vben/utils';

import { TreeSelect } from 'ant-design-vue';

import { getSimpleItemCategoryList } from '#/api/wms/md/item/category';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'WmsItemCategorySelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    allowClear: true,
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
  const data = buildStatusOptions(await getSimpleItemCategoryList());
  categoryTree.value = handleTree(data, 'id', 'parentId');
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return (
    traverseTreeValues(categoryTree.value, (node) => node).find(
      (item) => item.id === id,
    )?.name ?? ''
  );
}

/** 初始化 */
onMounted(getCategoryTree);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <TreeSelect
    v-bind="$attrs"
    v-model:value="selectValue"
    :allow-clear="allowClear"
    :disabled="disabled"
    :field-names="{ children: 'children', label: 'name', value: 'id' }"
    :placeholder="placeholder"
    :tree-data="categoryTree"
    class="w-full"
    tree-default-expand-all
    tree-node-filter-prop="name"
    show-search
  />
</template>

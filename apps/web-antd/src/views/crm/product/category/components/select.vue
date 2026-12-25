<!-- CRM 产品分类选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';
import { handleTree, traverseTreeValues } from '@vben/utils';

import { getProductCategoryList } from '#/api/crm/product/category';

defineOptions({ name: 'CrmProductCategorySelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 产品分类编号

const ApiTreeSelect = globalShareState.getComponents().ApiTreeSelect; // 当前应用注册的 ApiTreeSelect
const apiTreeSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载产品分类选项 */
async function loadProductCategoryOptions() {
  return handleTree(await getProductCategoryList());
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  const options = traverseTreeValues(
    apiTreeSelectRef.value?.getOptions() ?? [],
    (node) => node,
  );
  return options.find((option) => option.value === id)?.label ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiTreeSelect
    ref="apiTreeSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="loadProductCategoryOptions"
    children-field="children"
    label-field="name"
    value-field="id"
  />
</template>

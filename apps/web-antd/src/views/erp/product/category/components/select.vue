<!-- ERP 产品分类选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';
import { handleTree, traverseTreeValues } from '@vben/utils';

import { getSimpleProductCategoryList } from '#/api/erp/product/category';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'ErpProductCategorySelect', inheritAttrs: false });

const props = defineProps<{
  status?: number; // 只查询该状态的产品分类，参见 CommonStatusEnum 枚举；不传时查询全部
}>();

const modelValue = defineModel<number>(); // 产品分类编号

const ApiTreeSelect = globalShareState.getComponents().ApiTreeSelect; // 当前应用注册的 ApiTreeSelect
const apiTreeSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载产品分类选项 */
async function loadProductCategoryOptions() {
  return handleTree(
    buildStatusOptions(await getSimpleProductCategoryList(props.status)),
  );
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

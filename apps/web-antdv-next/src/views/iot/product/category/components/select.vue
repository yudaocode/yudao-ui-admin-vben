<!-- IoT 产品分类选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleProductCategoryList } from '#/api/iot/product/category';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'IotProductCategorySelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 产品分类编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载产品分类选项 */
async function loadProductCategoryOptions() {
  return buildStatusOptions(await getSimpleProductCategoryList());
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  const options = apiSelectRef.value?.getOptions() ?? [];
  return options.find((option) => option.value === id)?.label ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="loadProductCategoryOptions"
    label-field="name"
    value-field="id"
  />
</template>

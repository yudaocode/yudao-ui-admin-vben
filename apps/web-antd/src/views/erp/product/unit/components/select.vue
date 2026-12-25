<!-- ERP 产品单位选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleProductUnitList } from '#/api/erp/product/unit';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'ErpProductUnitSelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 产品单位编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载产品单位选项 */
async function loadProductUnitOptions() {
  return buildStatusOptions(await getSimpleProductUnitList());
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
    :api="loadProductUnitOptions"
    label-field="name"
    value-field="id"
  />
</template>

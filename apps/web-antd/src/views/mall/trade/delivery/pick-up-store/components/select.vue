<!-- 自提门店选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleDeliveryPickUpStoreList } from '#/api/mall/trade/delivery/pick-up-store';

defineOptions({ name: 'PickUpStoreSelect', inheritAttrs: false });

const modelValue = defineModel<number | number[]>(); // 自提门店编号，多选时是数组

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载自提门店选项 */
async function loadDeliveryPickUpStoreOptions() {
  return await getSimpleDeliveryPickUpStoreList();
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value;
  const options = apiSelectRef.value?.getOptions() ?? [];
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => options.find((option) => option.value === id)?.label)
    .filter(Boolean)
    .join('、');
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="loadDeliveryPickUpStoreOptions"
    label-field="name"
    value-field="id"
  />
</template>

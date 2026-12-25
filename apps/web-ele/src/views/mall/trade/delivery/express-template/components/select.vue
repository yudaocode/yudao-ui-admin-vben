<!-- 运费模板选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleDeliveryExpressTemplateList } from '#/api/mall/trade/delivery/express-template';

defineOptions({ name: 'DeliveryExpressTemplateSelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 运费模板编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载运费模板选项 */
async function loadDeliveryExpressTemplateOptions() {
  return await getSimpleDeliveryExpressTemplateList();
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
    :api="loadDeliveryExpressTemplateOptions"
    label-field="name"
    value-field="id"
  />
</template>

<!-- 回款期数选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import type { CrmReceivablePlanRespVO } from '#/api/crm/receivable/plan';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

defineOptions({ name: 'CrmReceivablePlanSelect', inheritAttrs: false });

defineProps<{
  options?: (CrmReceivablePlanRespVO & { disabled?: boolean })[]; // 父级按关联条件加载的选项：禁选规则由父级标记 disabled
}>();

const modelValue = defineModel<number>(); // 回款计划编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 获取期数的显示文本 */
function getPlanLabel(plan: CrmReceivablePlanRespVO) {
  return `第 ${plan.period} 期`;
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  const options = apiSelectRef.value?.getOptions() ?? [];
  return String(options.find((option) => option.value === id)?.label ?? '');
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :label-fn="getPlanLabel"
    :options="options"
    value-field="id"
  />
</template>

<!-- 绩效归档计划选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getPerformanceArchivePlanSimpleList } from '#/api/hrm/performance/assessment';

defineOptions({ name: 'HrmPerformanceArchivePlanSelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 绩效计划编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载绩效归档计划选项 */
async function loadArchivePlanOptions() {
  return await getPerformanceArchivePlanSimpleList();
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
    :api="loadArchivePlanOptions"
    label-field="name"
    value-field="id"
  />
</template>

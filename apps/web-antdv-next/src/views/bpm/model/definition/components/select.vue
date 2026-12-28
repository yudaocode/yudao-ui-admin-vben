<!-- BPM 流程定义选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleProcessDefinitionList } from '#/api/bpm/definition';

defineOptions({ name: 'BpmProcessDefinitionSelect', inheritAttrs: false });

const modelValue = defineModel<string>(); // 流程定义标识

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载流程定义选项 */
async function loadProcessDefinitionOptions() {
  return await getSimpleProcessDefinitionList();
}

/** 格式化选中值 */
function format(value?: string) {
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
    :api="loadProcessDefinitionOptions"
    label-field="name"
    value-field="key"
  />
</template>

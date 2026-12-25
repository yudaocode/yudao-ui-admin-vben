<!-- 字典类型选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleDictTypeList } from '#/api/system/dict/type';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'SystemDictTypeSelect', inheritAttrs: false });

const modelValue = defineModel<string>(); // 字典类型标识

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载字典类型选项 */
async function loadDictTypeOptions() {
  return buildStatusOptions(await getSimpleDictTypeList());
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
    :api="loadDictTypeOptions"
    label-field="name"
    value-field="type"
  />
</template>

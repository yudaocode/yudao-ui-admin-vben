<!-- CRM 商机状态组选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleBusinessStatusTypeList } from '#/api/crm/business/status';

defineOptions({ name: 'CrmBusinessStatusTypeSelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 商机状态组编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载商机状态组选项 */
async function loadBusinessStatusTypeOptions() {
  return await getSimpleBusinessStatusTypeList();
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
    :api="loadBusinessStatusTypeOptions"
    label-field="name"
    value-field="id"
  />
</template>

<!-- 联系人选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import type { CrmContactRespVO } from '#/api/crm/contact';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

defineOptions({ name: 'CrmContactSelect', inheritAttrs: false });

defineProps<{
  options?: (CrmContactRespVO & { disabled?: boolean })[]; // 父级按关联条件加载的选项
}>();

const modelValue = defineModel<number>(); // 联系人编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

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
    label-field="name"
    :options="options"
    value-field="id"
  />
</template>

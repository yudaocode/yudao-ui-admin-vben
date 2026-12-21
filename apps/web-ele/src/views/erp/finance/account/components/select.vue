<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref, watch } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleAccountList } from '#/api/erp/finance/account';

defineOptions({ name: 'ErpAccountSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    autoSelect?: boolean; // 选项加载后值仍为空时，选中唯一的默认账户
    disabled?: boolean;
    modelValue?: null | number;
  }>(),
  {
    autoSelect: false,
    disabled: false,
    modelValue: undefined,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined];
}>();

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const hasValue = ref(false); // 曾经有值（含回填后清空）就不再补默认账户

/** 获取默认账户选项：禁用、曾有值或默认账户不唯一时不选 */
function getDefaultAccount(options: ApiComponentOptionsItem[]) {
  if (props.disabled || hasValue.value) {
    return undefined;
  }
  const defaultOptions = options.filter((option) => option.defaultStatus);
  return defaultOptions.length === 1 ? defaultOptions[0] : undefined;
}

watch(
  () => props.modelValue,
  (value) => {
    if (value !== undefined && value !== null) {
      hasValue.value = true;
    }
  },
  { immediate: true },
);
</script>

<template>
  <ApiSelect
    v-bind="$attrs"
    :api="getSimpleAccountList"
    :auto-select="autoSelect ? getDefaultAccount : false"
    :disabled="disabled"
    :model-value="modelValue"
    label-field="name"
    value-field="id"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

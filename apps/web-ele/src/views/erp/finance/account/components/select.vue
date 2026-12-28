<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref, watch } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleAccountList } from '#/api/erp/finance/account';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'ErpAccountSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    autoSelect?: boolean; // 选项加载后值仍为空时，选中唯一的默认账户
    disabled?: boolean;
    modelValue?: null | number;
    status?: number; // 只查询该状态的账户，参见 CommonStatusEnum 枚举；不传时查询全部
  }>(),
  {
    autoSelect: false,
    disabled: false,
    modelValue: undefined,
    status: undefined,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined];
}>();

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const hasValue = ref(false); // 曾经有值（含回填后清空）就不再补默认账户
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载结算账户选项 */
async function loadAccountOptions() {
  return buildStatusOptions(await getSimpleAccountList(props.status));
}

/** 获取默认账户选项：禁用、曾有值或可用的默认账户不唯一时不选 */
function getDefaultAccount(options: ApiComponentOptionsItem[]) {
  if (props.disabled || hasValue.value) {
    return undefined;
  }
  const defaultOptions = options.filter(
    (option) => option.defaultStatus && !option.disabled,
  );
  return defaultOptions.length === 1 ? defaultOptions[0] : undefined;
}

/** 格式化选中值 */
function format(value?: null | number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  const options = apiSelectRef.value?.getOptions() ?? [];
  return options.find((option) => option.value === id)?.label ?? '';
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

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    v-bind="$attrs"
    :api="loadAccountOptions"
    :auto-select="autoSelect ? getDefaultAccount : false"
    :disabled="disabled"
    :model-value="modelValue"
    label-field="name"
    value-field="id"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

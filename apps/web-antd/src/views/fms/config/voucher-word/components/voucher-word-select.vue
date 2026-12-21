<script lang="ts" setup>
import type { FmsVoucherWordRespVO } from '#/api/fms/config/voucher-word';

import { computed } from 'vue';

import { parseId } from '@vben/utils';

import { Select } from 'ant-design-vue';

defineOptions({ name: 'FmsVoucherWordSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    filterable?: boolean;
    modelValue?: number;
    options: FmsVoucherWordRespVO[];
    placeholder?: string;
  }>(),
  {
    clearable: false,
    disabled: false,
    filterable: false,
    modelValue: undefined,
    placeholder: '请选择凭证字',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined];
}>();

const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', parseId(value)),
});

const selectOptions = computed(() =>
  props.options
    .filter(
      (item): item is FmsVoucherWordRespVO & { id: number } =>
        item.id !== undefined,
    )
    .map((item) => ({ label: item.name, value: item.id })),
); // 过滤掉缺少编号的凭证字，保证选项 value 稳定

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return selectOptions.value.find((item) => item.value === id)?.label ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-model:value="selectValue"
    :allow-clear="clearable"
    :disabled="disabled"
    :options="selectOptions"
    :placeholder="placeholder"
    :show-search="filterable"
    class="w-full"
    option-filter-prop="label"
  />
</template>

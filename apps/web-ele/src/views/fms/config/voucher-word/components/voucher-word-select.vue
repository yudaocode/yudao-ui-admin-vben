<script lang="ts" setup>
import type { FmsVoucherWordRespVO } from '#/api/fms/config/voucher-word';

import { computed } from 'vue';

import { parseId } from '@vben/utils';

import { ElOption, ElSelect } from 'element-plus';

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

const voucherWordOptions = computed(() =>
  props.options.filter(
    (item): item is FmsVoucherWordRespVO & { id: number } =>
      item.id !== undefined,
  ),
); // 过滤掉缺少编号的凭证字，保证选项 key 稳定

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return voucherWordOptions.value.find((item) => item.id === id)?.name ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :filterable="filterable"
    :placeholder="placeholder"
    class="w-full"
  >
    <ElOption
      v-for="item in voucherWordOptions"
      :key="item.id"
      :label="item.name"
      :value="item.id"
    />
  </ElSelect>
</template>

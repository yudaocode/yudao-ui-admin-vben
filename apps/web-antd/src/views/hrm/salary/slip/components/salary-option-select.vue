<script lang="ts" setup>
import type { HrmSalaryOptionRespVO } from '#/api/hrm/salary/config/option';

import { computed, ref } from 'vue';

import { HrmSalaryOptionCategoryCode } from '@vben/constants';

import { Select } from 'ant-design-vue';

import { getSimpleSalaryOptionList } from '#/api/hrm/salary/config/option';

defineOptions({ name: 'HrmSalaryOptionSelect' });

const props = withDefaults(
  defineProps<{
    adjustable?: boolean;
    disabledCodes?: number[];
    modelValue?: number[];
    placeholder?: string;
  }>(),
  {
    adjustable: undefined,
    disabledCodes: () => [],
    modelValue: () => [],
    placeholder: '请选择薪资项',
  },
);

const emit = defineEmits<{
  change: [value: number[]];
  'update:modelValue': [value: number[]];
}>();

const loading = ref(false);
const optionList = ref<HrmSalaryOptionRespVO[]>([]);
const selectableOptionList = computed(() =>
  optionList.value.filter(
    (option) => option.parentCode !== HrmSalaryOptionCategoryCode.ROOT,
  ),
);
const selectedCodes = computed({
  get: () => props.modelValue,
  set: (value: number[]) => {
    emit('update:modelValue', value);
    emit('change', value);
  },
});

/** 加载薪资项选项 */
async function init() {
  if (optionList.value.length === 0) {
    loading.value = true;
    try {
      optionList.value = await getSimpleSalaryOptionList(props.adjustable);
    } finally {
      loading.value = false;
    }
  }
  return optionList.value;
}

/** 格式化选中值 */
function format(value?: number[]) {
  const codes = (arguments.length > 0 ? value : props.modelValue) ?? [];
  return codes
    .map((code) => {
      const option = selectableOptionList.value.find(
        (item) => item.code === code,
      );
      return option ? `${option.name} / ${option.code}` : '';
    })
    .filter(Boolean)
    .join('、');
}

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, init });
</script>

<template>
  <Select
    v-model:value="selectedCodes"
    :loading="loading"
    :options="
      selectableOptionList.map((option) => ({
        disabled: disabledCodes.includes(option.code),
        label: `${option.name} / ${option.code}`,
        value: option.code,
      }))
    "
    :placeholder="placeholder"
    allow-clear
    class="w-full"
    mode="multiple"
    show-search
  />
</template>

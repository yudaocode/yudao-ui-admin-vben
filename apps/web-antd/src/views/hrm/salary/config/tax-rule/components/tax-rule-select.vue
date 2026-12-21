<script lang="ts" setup>
import type { HrmSalaryTaxRuleRespVO } from '#/api/hrm/salary/config/tax-rule';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSalaryTaxRuleList } from '#/api/hrm/salary/config/tax-rule';

defineOptions({ name: 'HrmSalaryTaxRuleSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择计税规则',
  },
);

const emit = defineEmits<{
  change: [rule: HrmSalaryTaxRuleRespVO | undefined];
  'update:modelValue': [value?: number];
}>();

const loading = ref(false);
const options = ref<(HrmSalaryTaxRuleRespVO & { id: number })[]>([]);

const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
});

/** 加载个税方案选项 */
async function loadOptions() {
  loading.value = true;
  try {
    const data = await getSalaryTaxRuleList();
    options.value = data.filter(
      (item): item is HrmSalaryTaxRuleRespVO & { id: number } =>
        item.id !== undefined,
    );
  } finally {
    loading.value = false;
  }
}

/** 通知选中的个税方案 */
function handleChange(value: unknown) {
  emit(
    'change',
    options.value.find((item) => item.id === value),
  );
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return options.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(loadOptions);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-model:value="selectValue"
    :allow-clear="allowClear"
    :disabled="disabled"
    :loading="loading"
    :options="options.map((item) => ({ label: item.name, value: item.id }))"
    :placeholder="placeholder"
    class="w-full"
    show-search
    option-filter-prop="label"
    @change="handleChange"
  />
</template>

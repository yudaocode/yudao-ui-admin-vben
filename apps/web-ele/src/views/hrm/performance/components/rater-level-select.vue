<script lang="ts" setup>
import { computed } from 'vue';

import { HRM_PERFORMANCE_RATER_MAX_LEVEL } from '@vben/constants';

import { ElOption, ElSelect } from 'element-plus';

import { formatHrmPerformanceRaterLevel } from '#/views/hrm/utils';

defineOptions({ name: 'HrmPerformanceRaterLevelSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
    raterType?: number;
  }>(),
  {
    clearable: false,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择层级',
    raterType: undefined,
  },
);

const emit = defineEmits<{
  change: [value: number | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const levels = Array.from(
  { length: HRM_PERFORMANCE_RATER_MAX_LEVEL },
  (_, index) => index + 1,
);

const options = computed(() =>
  levels.map((level) => ({
    label: formatHrmPerformanceRaterLevel(props.raterType, level),
    value: level,
  })),
);

const selectValue = computed({
  get: () => props.modelValue,
  set: (value: number | undefined) => {
    emit('update:modelValue', value);
    emit('change', value);
  },
});

/** 格式化选中值 */
function format(value?: number) {
  const level = arguments.length > 0 ? value : props.modelValue;
  return options.value.find((item) => item.value === level)?.label ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :placeholder="placeholder"
    class="w-full"
  >
    <ElOption
      v-for="item in options"
      :key="item.value"
      :label="item.label"
      :value="item.value"
    />
  </ElSelect>
</template>

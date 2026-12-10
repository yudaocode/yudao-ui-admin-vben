<script lang="ts" setup>
import type { AjExcelParamConfig } from '@vben/plugins/ajreport/runtime';

import { computed } from 'vue';

import { AJ_EXCEL_PARAM_TYPE } from '@vben/plugins/ajreport';

import { DatePicker, Input, Select } from 'ant-design-vue';

/**
 * 查询参数的一个控件（上游跟进 UP-F01、AF.01、AF.02）：Excel 查看器（含匿名分享）共用。
 * 按查看设置的控件类型显示日期、日期时间、下拉（字典或固定选项，可多选）、数字或文本；没有设置时为文本框，同旧报表。
 * 值的格式不变：日期为 YYYY-MM-DD、日期时间为 YYYY-MM-DD HH:mm:ss；数字框的值仍是文本（0 原样提交），
 * 多选为数组，由调用方按英文逗号拼接后提交
 */
defineOptions({ name: 'AjQueryParamField' });

const props = withDefaults(
  defineProps<{
    config?: AjExcelParamConfig;
    // null（模板已有的 NULL、清空的日期）、undefined 不做类型检查
    modelValue?: any;
    placeholder?: string;
    size?: 'large' | 'middle' | 'small';
    widthClass?: string;
  }>(),
  {
    config: undefined,
    modelValue: undefined,
    placeholder: '',
    size: 'middle',
    widthClass: '!w-full',
  },
);

const emit = defineEmits<{ 'update:modelValue': [value: any] }>();

const isDate = computed(() => props.config?.type === AJ_EXCEL_PARAM_TYPE.DATE);
const isDatetime = computed(
  () => props.config?.type === AJ_EXCEL_PARAM_TYPE.DATETIME,
);
const isSelect = computed(
  () =>
    props.config?.type === AJ_EXCEL_PARAM_TYPE.SELECT && !!props.config.options,
);
const isNumber = computed(
  () => props.config?.type === AJ_EXCEL_PARAM_TYPE.NUMBER,
);

/** 日期框的值：只接受字符串，null、undefined 显示为空 */
const dateValue = computed(() =>
  typeof props.modelValue === 'string' && props.modelValue
    ? props.modelValue
    : undefined,
);

/** 日期框清空时统一为 null（同 Element Plus），保留参数键，仍绑定 SQL NULL */
function handleDateChange(value: unknown) {
  emit('update:modelValue', value || null);
}

/** 文本框、数字框：值仍是文本；清空时为空串 */
function handleInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value);
}
</script>

<template>
  <DatePicker
    v-if="isDate || isDatetime"
    :value="dateValue"
    :class="widthClass"
    :show-time="isDatetime"
    :value-format="isDate ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'"
    :size="size"
    :placeholder="placeholder"
    @update:value="handleDateChange"
  />
  <Select
    v-else-if="isSelect"
    :value="modelValue ?? undefined"
    :class="widthClass"
    :mode="config?.multiple ? 'multiple' : undefined"
    :options="config?.options"
    :size="size"
    :placeholder="placeholder"
    max-tag-count="responsive"
    allow-clear
    show-search
    option-filter-prop="label"
    @update:value="emit('update:modelValue', $event)"
  />
  <Input
    v-else
    :value="modelValue ?? undefined"
    :class="widthClass"
    :type="isNumber ? 'number' : 'text'"
    :size="size"
    :placeholder="placeholder"
    allow-clear
    @change="handleInput"
  />
</template>

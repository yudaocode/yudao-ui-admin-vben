<!--
  大屏时间筛选组件的界面（运行时 widgetFormTime.vue 算好选择器类型、输出格式、快捷项、可选范围，
  change 时校验范围后向联动目标发送）
-->
<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type { CSSProperties, PropType } from 'vue';

import { computed, ref } from 'vue';

import { DateRangePicker } from 'antdv-next';
import dayjs from 'dayjs';

defineOptions({ name: 'AjWidgetFormTimeView' });

const props = defineProps({
  modelValue: {
    type: [String, Array] as PropType<'' | string[]>,
    default: '',
  },
  pickerType: {
    type: String as PropType<'daterange' | 'datetimerange' | 'monthrange'>,
    default: 'datetimerange',
  },
  valueFormat: { type: String, default: 'YYYY-MM-DD HH:mm:ss' },
  shortcuts: {
    type: Array as PropType<{ text: string; value: () => Date[] }[]>,
    default: () => [],
  },
  disabledDate: {
    type: Function as PropType<(date: Date) => boolean>,
    default: undefined,
  },
  pickerStyle: { type: Object as PropType<CSSProperties>, default: () => ({}) },
});
const emit = defineEmits<{
  change: [value: null | string[]];
  'update:modelValue': [value: '' | string[]];
}>();

const pickerValue = computed(() =>
  Array.isArray(props.modelValue) && props.modelValue.length > 0
    ? (props.modelValue as [string, string])
    : undefined,
); // 运行时用 '' 表示未选；antdv-next 的范围选择器未选时为 undefined

const picker = computed(() =>
  props.pickerType === 'monthrange' ? 'month' : 'date',
); // 月份范围用月份面板，日期时间范围带时间选择
const showTime = computed(() => props.pickerType === 'datetimerange');

/**
 * 快捷项（源 shortcuts 的 { text, value() }）：antd 的 presets 是固定的值，
 * 每次打开面板时重新计算，「最近一周」这类相对当前时间的范围才不会过期
 */
const openTick = ref(0);
const presets = computed(() => {
  void openTick.value;
  return props.shortcuts.map((item) => {
    const [start, end] = item.value();
    return {
      label: item.text,
      value: [dayjs(start), dayjs(end)] as [Dayjs, Dayjs],
    };
  });
});

/** 打开面板时重新计算快捷项 */
function handleOpenChange(open: boolean) {
  if (open) {
    openTick.value++;
  }
}

const pickerDisabledDate = computed(() => {
  const disabledDate = props.disabledDate;
  return disabledDate
    ? (current: Dayjs) => disabledDate(current.toDate())
    : undefined;
}); // 可选范围：运行时按 Date 判断，antd 传入的是 dayjs

/** 选中、清空：先回写值，再通知运行时校验范围、联动；清空时值为 null */
function handleChange(value: unknown) {
  const next = Array.isArray(value) ? (value as string[]) : null;
  emit('update:modelValue', next ?? '');
  emit('change', next);
}
</script>

<template>
  <DateRangePicker
    class="widget-form-time"
    :style="pickerStyle"
    :value="pickerValue"
    :value-format="valueFormat"
    :picker="picker"
    :show-time="showTime"
    :presets="presets"
    :disabled-date="pickerDisabledDate"
    @open-change="handleOpenChange"
    @change="handleChange"
  />
</template>

<!-- 日期范围控件的起止输入框需保持白底深色字，背景色设置只作用在外层容器上；
     设了半透明背景后文字几乎看不清（源 Element 版同样的处理） -->
<style scoped lang="scss">
.widget-form-time {
  :deep(.ant-picker-input > input) {
    padding: 0 4px;
    color: #606266;
    background-color: #fff;
  }

  :deep(.ant-picker-separator) {
    color: #303133;
  }
}
</style>

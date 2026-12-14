<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import { onMounted, ref } from 'vue';

import {
  getDateRange,
  getDayRange,
  getLast1Year,
  getLastNDays,
  getLastWeekRange,
  getThisMonthRange,
  getThisWeekRange,
} from '@vben/utils';

import { DatePicker, Radio, RadioGroup } from 'ant-design-vue';

import { $t } from '#/locales';
import { getRangePickerDefaultProps } from '#/utils/range-picker-props';

/** 快捷日期范围选择组件 */
defineOptions({ name: 'ShortcutDateRangePicker' });

const emits = defineEmits<{
  change: [times: [Dayjs, Dayjs]];
}>();

const times = ref<[Dayjs, Dayjs]>(); // 日期范围

const rangePickerProps = getRangePickerDefaultProps();
const timeRangeOptions = [
  { label: $t('utils.rangePicker.yesterday'), days: 1 },
  { label: $t('utils.rangePicker.last7Days'), days: 7 },
  { label: $t('utils.rangePicker.last30Days'), days: 30 },
];
const shortcutDays = ref(7); // 日期快捷天数（单选按钮组），默认 7 天
const presets = ref(getPresets()); // 日期面板的快捷范围，打开面板时按当天重算

/** 获取日期面板的快捷选项 */
function getPresets(): { label: string; value: [Dayjs, Dayjs] }[] {
  return [
    { label: $t('utils.rangePicker.today'), value: getDayRange(new Date(), 0) },
    { label: $t('utils.rangePicker.yesterday'), value: getLastNDays(1) },
    { label: $t('utils.rangePicker.last7Days'), value: getLastNDays(7) },
    { label: $t('utils.rangePicker.last30Days'), value: getLastNDays(30) },
    { label: $t('utils.rangePicker.thisWeek'), value: getThisWeekRange() },
    { label: $t('utils.rangePicker.lastWeek'), value: getLastWeekRange() },
    { label: $t('utils.rangePicker.thisMonth'), value: getThisMonthRange() },
    { label: $t('utils.rangePicker.last1Year'), value: getLast1Year() },
  ];
}

/** 快捷日期单选按钮选中 */
function handleShortcutDaysChange() {
  times.value = getLastNDays(shortcutDays.value);
  emitDateRangePicker();
}

/** 日期范围改变 */
function handleDateRangeChange() {
  // 按天补齐起止时间（日期面板不带时间，手动选择的结束日可能是 00:00:00），与单选快捷项一样传 Dayjs
  if (times.value && times.value.length === 2) {
    times.value = getDateRange(times.value[0], times.value[1]);
  }
  emitDateRangePicker();
}

/** 日期面板打开时重算快捷范围 */
function handleOpenChange(open: boolean) {
  if (open) {
    presets.value = getPresets();
  }
}

/** 触发时间范围选中事件 */
function emitDateRangePicker() {
  if (times.value && times.value.length === 2) {
    emits('change', times.value);
  }
}

/** 初始化 */
onMounted(() => {
  handleShortcutDaysChange();
});

defineExpose({ times }); // 暴露当前日期范围，与 change 事件的参数一致
</script>

<template>
  <div class="flex items-center gap-2">
    <RadioGroup v-model:value="shortcutDays" @change="handleShortcutDaysChange">
      <Radio
        v-for="option in timeRangeOptions"
        :key="option.days"
        :value="option.days"
      >
        {{ option.label }}
      </Radio>
    </RadioGroup>
    <DatePicker.RangePicker
      v-model:value="times"
      :format="rangePickerProps.format"
      :value-format="rangePickerProps.valueFormat"
      :placeholder="rangePickerProps.placeholder"
      :presets="presets"
      class="!w-full !max-w-96"
      @change="handleDateRangeChange"
      @open-change="handleOpenChange"
    />
    <slot></slot>
  </div>
</template>

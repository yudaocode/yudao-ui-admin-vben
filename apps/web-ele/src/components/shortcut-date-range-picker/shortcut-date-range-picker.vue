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

import { ElDatePicker, ElRadio, ElRadioGroup } from 'element-plus';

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
const shortcuts = [
  {
    text: $t('utils.rangePicker.today'),
    value: () => getDayRange(new Date(), 0),
  },
  { text: $t('utils.rangePicker.yesterday'), value: () => getLastNDays(1) },
  { text: $t('utils.rangePicker.last7Days'), value: () => getLastNDays(7) },
  { text: $t('utils.rangePicker.last30Days'), value: () => getLastNDays(30) },
  { text: $t('utils.rangePicker.thisWeek'), value: getThisWeekRange },
  { text: $t('utils.rangePicker.lastWeek'), value: getLastWeekRange },
  { text: $t('utils.rangePicker.thisMonth'), value: getThisMonthRange },
  { text: $t('utils.rangePicker.last1Year'), value: getLast1Year },
]; // 日期面板的快捷选项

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
    <ElRadioGroup v-model="shortcutDays" @change="handleShortcutDaysChange">
      <ElRadio
        v-for="option in timeRangeOptions"
        :key="option.days"
        :value="option.days"
      >
        {{ option.label }}
      </ElRadio>
    </ElRadioGroup>
    <ElDatePicker
      v-model="times as any"
      type="daterange"
      :shortcuts="shortcuts"
      :format="rangePickerProps.format"
      :value-format="rangePickerProps.valueFormat"
      :start-placeholder="rangePickerProps.startPlaceholder"
      :end-placeholder="rangePickerProps.endPlaceholder"
      :default-time="rangePickerProps.defaultTime as any"
      class="!w-[215px]"
      @change="handleDateRangeChange"
    />
    <slot></slot>
  </div>
</template>

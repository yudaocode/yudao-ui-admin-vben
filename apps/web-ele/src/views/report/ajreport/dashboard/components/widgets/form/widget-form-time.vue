<!--
  大屏时间筛选组件的界面（运行时 widgetFormTime.vue 算好选择器类型、输出格式、快捷项、可选范围，
  change 时校验范围后向联动目标发送）
-->
<script lang="ts" setup>
import type { CSSProperties, PropType } from 'vue';

import { ElDatePicker } from 'element-plus';

defineOptions({ name: 'AjWidgetFormTimeView' });

defineProps({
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
</script>

<template>
  <ElDatePicker
    :style="pickerStyle"
    :model-value="modelValue"
    :value-format="valueFormat"
    :shortcuts="shortcuts"
    :disabled-date="disabledDate"
    :type="pickerType"
    @update:model-value="(value) => emit('update:modelValue', value ?? '')"
    @change="
      (value: unknown) => emit('change', (value as null | string[]) ?? null)
    "
  />
</template>

<!-- 日期范围控件的起止输入框需保持白底深色字，背景色设置只作用在外层容器上；
     Element Plus 的输入框默认透明，设了半透明背景后文字几乎看不清。
     日期控件根节点拿不到本组件的 scoped 标记，所以这里用不带 scoped 的样式，并限定在设计器/查看器根类之下 -->
<style lang="scss">
.aj-dashboard-designer,
.aj-dashboard-viewer {
  .el-date-editor.el-range-editor .el-range-input {
    color: #606266;
    background-color: #fff;
  }

  .el-date-editor.el-range-editor .el-range-separator {
    color: #303133;
  }
}
</style>

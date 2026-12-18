<!--
 * @Descripttion: 报表设计--报表管理
 * @Author: Devli
 * @Date: 2021-4-9 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2022-05-17 17:38:44
-->
<script lang="ts" setup>
import type { Color } from 'antdv-next';

import { ref, watch } from 'vue';

import { ColorPicker, Input } from 'antdv-next';

defineOptions({ name: 'ColorPicker' });

const props = withDefaults(
  defineProps<{
    value?: string;
  }>(),
  {
    value: '',
  },
);
const emit = defineEmits<{
  'update:value': [colorValue: string];
  change: [colorValue: string];
}>();

/** 取色面板的预设色（同源 predefine），带透明度选择（同源 show-alpha） */
const presets = [
  {
    label: '预设颜色',
    colors: [
      '#ff4500',
      '#ff8c00',
      '#ffd700',
      '#90ee90',
      '#00ced1',
      '#1e90ff',
      '#c71585',
    ],
  },
];

const colorValue = ref(props.value || '');

watch(
  () => props.value,
  (val) => {
    colorValue.value = val || '';
  },
);

/** 输入框回车或失焦、取色器选定后回传 */
function changeColor(val?: null | string) {
  colorValue.value = val || '';
  emit('update:value', colorValue.value);
  emit('change', colorValue.value);
}

/**
 * 取色器选定（松开拖动）后回传，格式同源 ElColorPicker show-alpha 的输出 rgba(r, g, b, a)；
 * 取色器的初始值是配置里的颜色（含 rgba），只改色相时透明度沿用原值
 */
function formatRgba(color: Color) {
  const { r, g, b, a } = color.toRgb();
  return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(2))})`;
}

function handlePickerComplete(color: Color) {
  changeColor(formatRgba(color));
}

/** 拖动过程中只更新本地显示（取色器是受控的，不更新会停在原色），松手后再回传 */
function handlePickerChange(color: Color) {
  colorValue.value = formatRgba(color);
}

/** 输入过程中不回传；点清除图标（事件类型为 click）时立即回传空值 */
function handleInputChange(event: Event) {
  if (event.type === 'click' && !colorValue.value) {
    changeColor('');
  }
}
</script>

<template>
  <Input
    v-model:value="colorValue"
    allow-clear
    placeholder="请输入颜色"
    size="small"
    @blur="changeColor(colorValue)"
    @change="handleInputChange"
    @press-enter="changeColor(colorValue)"
  >
    <template #addonAfter>
      <ColorPicker
        :value="colorValue || undefined"
        :presets="presets"
        size="small"
        @change="handlePickerChange"
        @change-complete="handlePickerComplete"
      />
    </template>
  </Input>
</template>

<style lang="scss" scoped>
/* 取色块嵌在后缀槽里，去掉槽的内边距 */
:deep(.ant-input-group-addon:has(.ant-color-picker-trigger)) {
  padding: 0 2px !important;
}
</style>

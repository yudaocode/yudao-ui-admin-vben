<!-- 大屏输入框组件的界面（运行时 widgetInput.vue 算好样式，change 时向联动目标发送） -->
<script lang="ts" setup>
import type { CSSProperties } from 'vue';

import { ref } from 'vue';

import { Input } from 'ant-design-vue';

defineOptions({ name: 'AjWidgetInputView' });

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    placeholder?: string;
    inputStyle?: CSSProperties;
  }>(),
  {
    modelValue: '',
    placeholder: '',
    inputStyle: () => ({}),
  },
);
const emit = defineEmits<{
  change: [value: string];
  'update:modelValue': [value: string];
}>();

/**
 * 输入完成（回车或失焦）且值有变化时才发 change，同源原生 change 事件的时机；
 * antd Input 的 change 是逐字触发，不能直接用。聚焦时记下当前值作为比较起点（值可能被联动、配置改过）
 */
const committedValue = ref(props.modelValue);

/** 聚焦时记下当前值 */
function markFocus() {
  committedValue.value = props.modelValue;
}

/** 值有变化时发 change */
function commit() {
  if (props.modelValue === committedValue.value) {
    return;
  }
  committedValue.value = props.modelValue;
  emit('change', props.modelValue);
}
</script>

<template>
  <Input
    class="widget-input"
    :style="inputStyle"
    :value="modelValue"
    :placeholder="placeholder"
    @update:value="(value) => emit('update:modelValue', value ?? '')"
    @focus="markFocus"
    @blur="commit"
    @press-enter="commit"
  />
</template>

<style scoped lang="scss">
/* 文字色、背景、字号跟随配置（写在根节点的行内样式上） */
.widget-input {
  height: 100%;
  font-size: inherit;
  color: inherit;
  background: inherit;

  &::placeholder {
    color: inherit;
    opacity: 0.6;
  }
}
</style>

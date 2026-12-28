<!-- 大屏输入框组件的界面（运行时 widgetInput.vue 算好样式，change 时向联动目标发送） -->
<script lang="ts" setup>
import type { CSSProperties } from 'vue';

import { ElInput } from 'element-plus';

defineOptions({ name: 'AjWidgetInputView' });

withDefaults(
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
</script>

<template>
  <ElInput
    class="widget-input"
    :style="inputStyle"
    :model-value="modelValue"
    :placeholder="placeholder"
    @update:model-value="(value) => emit('update:modelValue', value)"
    @change="(value) => emit('change', value)"
  />
</template>

<style scoped lang="scss">
.widget-input {
  :deep(.el-input__wrapper) {
    height: 100%;
    color: inherit;
    background: inherit;
  }

  :deep(.el-input__inner) {
    height: 100%;
    font-size: inherit;
    color: inherit;

    &::placeholder {
      color: inherit;
      opacity: 0.6;
    }
  }
}
</style>

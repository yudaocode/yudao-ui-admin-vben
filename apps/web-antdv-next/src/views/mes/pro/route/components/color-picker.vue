<!-- 甘特图颜色选择器（antdv-next 4.x 暂未提供 ColorPicker，封装原生 input[type=color]） -->
<script lang="ts" setup>
import { computed } from 'vue';

import { Button } from 'antdv-next';

defineOptions({ name: 'RouteColorPicker' });

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    modelValue?: string;
  }>(),
  {
    disabled: false,
    modelValue: '',
  },
);

const emit = defineEmits<{
  change: [value: string];
  'update:modelValue': [value: string];
}>();

const swatchValue = computed(() =>
  /^#[0-9a-f]{6}$/i.test(props.modelValue ?? '')
    ? (props.modelValue as string)
    : '#000000',
); // 用于 input[type=color] 的展示值，必须是合法 hex；非法时回退到 #000000 但不修改 modelValue

/** 颜色变化时同步 modelValue */
function handleColorChange(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  emit('update:modelValue', value);
  emit('change', value);
}

/** 清除颜色 */
function handleClear() {
  emit('update:modelValue', '');
  emit('change', '');
}
</script>

<template>
  <div class="flex items-center gap-2">
    <input
      class="route-color-picker__swatch"
      :disabled="disabled"
      type="color"
      :value="swatchValue"
      @change="handleColorChange"
      @input="handleColorChange"
    />
    <span v-if="modelValue">{{ modelValue }}</span>
    <Button
      v-if="modelValue"
      :disabled="disabled"
      type="link"
      @click="handleClear"
    >
      清空
    </Button>
  </div>
</template>

<style scoped>
.route-color-picker__swatch {
  inline-size: 36px;
  block-size: 28px;
  padding: 2px;
  cursor: pointer;
  border: 1px solid var(--ant-color-border, #d9d9d9);
  border-radius: 4px;
}

.route-color-picker__swatch:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>

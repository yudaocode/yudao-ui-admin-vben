<!-- 颜色输入框 -->
<script setup lang="ts">
import { computed } from 'vue';

import { PREDEFINE_COLORS } from '@vben/constants';

import { ElColorPicker, ElInput } from 'element-plus';

defineOptions({ name: 'ColorInput' });

const props = withDefaults(
  defineProps<{
    modelValue?: string;
  }>(),
  {
    modelValue: '',
  },
);

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const color = computed({
  get: () => props.modelValue,
  set: (val: string) => {
    emit('update:modelValue', val);
  },
});
</script>

<template>
  <ElInput v-model="color">
    <template #prepend>
      <ElColorPicker v-model="color" :predefine="PREDEFINE_COLORS" />
    </template>
  </ElInput>
</template>

<style scoped lang="scss">
:deep(.el-input-group__prepend) {
  padding: 0;
}
</style>

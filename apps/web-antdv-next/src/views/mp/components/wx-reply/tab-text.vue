<script lang="ts" setup>
import { computed } from 'vue';

import { TextArea } from 'antdv-next';

const props = defineProps<{
  modelValue?: null | string;
}>();

const emit = defineEmits<{
  input: [value: null | string];
  'update:modelValue': [value: null | string];
}>();

const content = computed({
  get: () => props.modelValue ?? '',
  set: (val: string) => {
    emit('update:modelValue', val || null);
    emit('input', val || null);
  },
});
</script>

<template>
  <TextArea v-model:value="content" :rows="5" placeholder="请输入内容" />
</template>

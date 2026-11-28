<!-- 标签选项 -->
<script setup lang="ts" generic="T extends number | string">
const props = withDefaults(
  defineProps<{
    modelValue?: T;
    tags?: { label: string; value: T }[];
  }>(),
  {
    modelValue: undefined,
    tags: () => [],
  },
);

const emits = defineEmits<{
  (e: 'update:modelValue', value: T): void;
}>();
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <span
      v-for="tag in props.tags"
      :key="tag.value"
      class="mb-2 cursor-pointer rounded border-2 border-solid border-border bg-card px-2 text-xs leading-6"
      :class="
        modelValue === tag.value && '!border-primary-500 !text-primary-500'
      "
      @click="emits('update:modelValue', tag.value)"
    >
      {{ tag.label }}
    </span>
  </div>
</template>

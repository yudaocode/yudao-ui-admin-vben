<script setup lang="ts">
/**
 * 报表组件运行时的错误提示条：资源包未配置、加载失败、渲染失败时显示在组件上方。
 * 不依赖具体组件库，各 Vben 变体共用；样式取主题的 destructive 色
 */
defineOptions({ name: 'AjRuntimeAlert' });

withDefaults(
  defineProps<{
    message: string;
    type?: 'error' | 'warning';
  }>(),
  { type: 'error' },
);
</script>

<template>
  <div
    role="alert"
    class="rounded-md border px-4 py-2 text-sm leading-6 shadow-sm"
    :class="
      type === 'error'
        ? 'border-destructive/40 bg-destructive/10 text-destructive'
        : 'border-warning/40 bg-warning/10 text-warning'
    "
  >
    {{ message }}
  </div>
</template>

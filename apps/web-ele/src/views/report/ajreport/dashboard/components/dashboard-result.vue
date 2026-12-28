<!-- 大屏查看器、设计器的整页状态提示（如无权限） -->
<script lang="ts" setup>
import { ElResult } from 'element-plus';

defineOptions({ name: 'AjDashboardResultView' });

withDefaults(
  defineProps<{
    status?: 'error' | 'info' | 'success' | 'warning';
    title?: string;
    subTitle?: string;
  }>(),
  {
    status: 'info',
    title: '',
    subTitle: '',
  },
);
</script>

<template>
  <ElResult :icon="status" :title="title" :sub-title="subTitle" />
</template>

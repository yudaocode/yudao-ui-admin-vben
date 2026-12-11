<!-- 大屏查看器、设计器的整页状态提示（如无权限） -->
<script lang="ts" setup>
import type { PropType } from 'vue';

import { ElResult } from 'element-plus';

defineOptions({ name: 'AjDashboardResultView' });

defineProps({
  status: {
    type: String as PropType<'error' | 'info' | 'success' | 'warning'>,
    default: 'info',
  },
  title: { type: String, default: '' },
  subTitle: { type: String, default: '' },
});
</script>

<template>
  <ElResult :icon="status" :title="title" :sub-title="subTitle" />
</template>

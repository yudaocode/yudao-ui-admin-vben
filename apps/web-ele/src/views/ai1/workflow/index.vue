<!-- AI 工作流：旧菜单入口（ai1/workflow/index），展示「我的工作流」；租户内全部工作流见「工作流管理」 -->
<script lang="ts" setup>
import MyWorkflow from './my/index.vue';

defineOptions({ name: 'AiWorkflow' });
</script>

<template>
  <MyWorkflow />
</template>

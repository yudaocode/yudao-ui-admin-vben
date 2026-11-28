<script lang="ts" setup>
import { Page } from '@vben/common-ui';

import Works from '../index/modules/works.vue';

/** AI 绘图：图片市场（独立隐藏路由，从工作台「图片市场」按钮进入） */
defineOptions({ name: 'AiImageMarket' });
</script>

<template>
  <Page auto-content-height>
    <Works scope="public" class="h-full" />
  </Page>
</template>

<script lang="ts" setup>
import { Page } from '@vben/common-ui';

import PublicList from '../project/modules/public-list.vue';

/** AI 短剧：短剧市场（独立隐藏路由，从我的项目「短剧市场」按钮进入） */
defineOptions({ name: 'AiDramaMarket' });
</script>

<template>
  <Page auto-content-height>
    <PublicList />
  </Page>
</template>

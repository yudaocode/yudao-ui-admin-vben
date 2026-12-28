<!-- 大屏预览页，也供匿名分享页复用 -->
<script lang="ts" setup>
import { AjDashboardViewer } from '@vben/plugins/ajreport/dashboard';

import { useDashboardHost } from '../runtime/host';

/**
 * 大屏预览（/report/aj/dashboard/viewer?reportCode=）：从列表的「预览」或设计器的「预览」在新窗口打开，整屏、不带后台布局；
 * 需要大屏查询或设计权限（查看器内判断）。
 * 也供匿名分享页复用：传入 shareToken 时凭令牌取设计和数据，令牌刷新由分享页 provide 的访问上下文负责；
 * 分享页统一传入的 fileName、refreshToken 大屏用不到，不透传到 DOM
 */
defineOptions({ name: 'ReportAjDashboardViewer', inheritAttrs: false });

withDefaults(
  defineProps<{
    shareToken?: string;
  }>(),
  {
    shareToken: '',
  },
);

const host = useDashboardHost();
</script>

<template>
  <div class="h-screen w-screen overflow-hidden">
    <AjDashboardViewer :host="host" :share-token="shareToken" />
  </div>
</template>

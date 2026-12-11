<!-- 大屏设计器 -->
<script lang="ts" setup>
import { AjDashboardDesigner } from '@vben/plugins/ajreport/dashboard';

import { useDashboardHost } from '../runtime/host';
import { dashboardDesignerUi } from './ui';

/**
 * 大屏设计器（/report/aj/dashboard/designer?reportCode=）：从列表的「设计」在新窗口打开，整屏、不带后台布局；
 * 需要大屏设计权限（设计器内判断）。设计器的左侧栏、按钮区、配置面板用 ant-design-vue（./ui.ts），只在本页加载
 */
defineOptions({ name: 'ReportAjDashboardDesigner' });

const host = { ...useDashboardHost(), designerUi: dashboardDesignerUi };
</script>

<template>
  <div class="h-screen w-screen overflow-hidden">
    <AjDashboardDesigner :host="host" />
  </div>
</template>

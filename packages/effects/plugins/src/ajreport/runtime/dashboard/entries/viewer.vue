<script lang="ts" setup>
/**
 * 大屏查看器的懒加载入口：属性原样交给查看器（host、shareToken、reportCode、embedded，见 viewer/index.vue）。
 * 查看器不依赖组件库：渲染组件里的交互控件、整页状态、详情弹窗、通知、图片预览由 host.ui 按宿主的组件库显示，
 * 组件库的样式、语言随宿主应用加载（见 host/ui.ts）。
 */
import type { PropType } from 'vue';

import type { AjDashboardHost } from '../host/types';

import Viewer from '../viewer/index.vue';

defineOptions({ name: 'AjDashboardViewerEntry', inheritAttrs: false });

defineProps({
  host: { type: Object as PropType<AjDashboardHost>, required: true },
});
</script>

<template>
  <Viewer v-bind="$attrs" :host="host" />
</template>

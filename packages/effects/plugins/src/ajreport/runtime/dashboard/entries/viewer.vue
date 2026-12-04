<script lang="ts" setup>
/**
 * 大屏查看器的懒加载入口：引入查看器用到的 Element Plus 样式，按宿主语言（默认简体中文）提供 Element Plus 配置，
 * 其余属性原样交给查看器（host、shareToken、reportCode、embedded，见 viewer/index.vue）。
 */
import type { PropType } from 'vue';

import type { AjDashboardHost } from '../host/types';

import { ElConfigProvider } from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';

import Viewer from '../viewer/index.vue';

import '../styles/element-plus-viewer';

defineOptions({ name: 'AjDashboardViewerEntry', inheritAttrs: false });

defineProps({
  host: { type: Object as PropType<AjDashboardHost>, required: true },
});
</script>

<template>
  <ElConfigProvider :locale="(host.elementPlusLocale as any) ?? zhCn">
    <Viewer v-bind="$attrs" :host="host" />
  </ElConfigProvider>
</template>

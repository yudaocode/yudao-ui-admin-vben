<script lang="ts" setup>
/**
 * 大屏设计器的懒加载入口：引入设计器（含画布里的渲染组件）用到的 Element Plus 样式，
 * 按宿主语言（默认简体中文）提供 Element Plus 配置，host 交给设计器（见 designer/index.vue）。
 * 设计器整屏显示，宿主路由页只负责挂载，不加后台布局。
 */
import type { PropType } from 'vue';

import type { AjDashboardHost } from '../host/types';

import { ElConfigProvider } from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';

import Designer from '../designer/index.vue';

import '../styles/element-plus-designer';

defineOptions({ name: 'AjDashboardDesignerEntry', inheritAttrs: false });

defineProps({
  host: { type: Object as PropType<AjDashboardHost>, required: true },
});
</script>

<template>
  <ElConfigProvider :locale="(host.elementPlusLocale as any) ?? zhCn">
    <Designer v-bind="$attrs" :host="host" />
  </ElConfigProvider>
</template>

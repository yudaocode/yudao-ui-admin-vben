<script lang="ts" setup>
/**
 * 大屏设计器的懒加载入口：host 交给设计器（见 designer/index.vue）。设计器整屏显示，宿主路由页只负责挂载，不加后台布局。
 * 设计器不依赖组件库：左侧栏、顶部按钮区、右侧配置面板、快捷键帮助由 host.designerUi 按宿主的组件库实现，
 * 组件库的样式、语言随宿主应用加载（见 host/ui.ts）。
 */
import type { PropType } from 'vue';

import type { AjDashboardHost } from '../host/types';

import Designer from '../designer/index.vue';

defineOptions({ name: 'AjDashboardDesignerEntry', inheritAttrs: false });

defineProps({
  host: { type: Object as PropType<AjDashboardHost>, required: true },
});
</script>

<template>
  <Designer v-bind="$attrs" :host="host" />
</template>

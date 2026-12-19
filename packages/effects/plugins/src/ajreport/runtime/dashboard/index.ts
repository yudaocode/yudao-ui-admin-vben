/**
 * AJ 大屏运行时（查看器、设计器）对宿主的入口（@vben/plugins/ajreport/dashboard）。
 *
 * 本文件只含类型和异步组件：查看器、设计器及其渲染组件、ECharts、地图数据都在各自的懒加载块里，
 * 宿主静态引用本入口不会把它们带进首屏。
 *
 * 运行时不依赖组件库：渲染组件里的交互控件、整页状态、详情弹窗、通知、图片预览由 host.ui 提供，设计器的左侧栏、
 * 顶部按钮区、右侧配置面板、快捷键帮助由 host.designerUi 提供，都按宿主的组件库实现（见 host/ui.ts）；
 * 设计器界面用到的共享业务逻辑从 @vben/plugins/ajreport/dashboard/designer-shared 取。
 *
 * 用法（宿主路由页）：
 *   <AjDashboardViewer :host="dashboardHost" />                       后台预览，reportCode 取自路由 query
 *   <AjDashboardViewer :host="dashboardHost" :share-token="token" />  匿名分享（分享页 provide 了 AjShareAccessContext 时以上下文为准）
 *   <AjDashboardDesigner :host="dashboardHost" />                      设计器，reportCode 取自路由 query
 * host 的接口见 ./host/types.ts（AjDashboardHost），界面合同见 ./host/ui.ts。
 *
 * 类型边界：画布引擎复用 Vue3 源工程的实现，按源工程的严格度单独检查（./tsconfig.json）。
 * 查看器、设计器入口用 import.meta.glob 懒加载：Vite 照常拆成独立的懒加载块，TypeScript 不沿它进入引擎源码，
 * 宿主应用的类型检查覆盖本文件、host/types.ts 与 host/ui.ts 的调用合同、JSON 编辑器，以及设计器界面经
 * designer-shared.ts 引用的业务逻辑
 */
import type { Component, DefineComponent } from 'vue';

import type { AjDashboardHost } from './host/types';

import { defineAsyncComponent } from 'vue';

export type {
  AjDashboardDataSetByCodeVO,
  AjDashboardDataSetSimpleVO,
  AjDashboardDesignReqVO,
  AjDashboardFileVO,
  AjDashboardHost,
  AjDashboardHostApi,
  AjDashboardHostMessage,
  AjDashboardHostModules,
  AjDashboardShareApi,
} from './host/types';
export type {
  AjDashboardDateShortcut,
  AjDashboardDesignerUi,
  AjDashboardImagePreviewOptions,
  AjDashboardNotifyHandle,
  AjDashboardNotifyOptions,
  AjDashboardResultProps,
  AjDashboardTableExportDialogProps,
  AjDashboardTableExportSummary,
  AjDashboardTablePaginationProps,
  AjDashboardUi,
  AjDashboardWidgetButtonProps,
  AjDashboardWidgetFormTimeProps,
  AjDashboardWidgetInputProps,
  AjDashboardWidgetSelectOption,
  AjDashboardWidgetSelectProps,
  AjDashboardWidgetViews,
} from './host/ui';

/** 查看器属性（见 viewer/index.vue） */
export interface AjDashboardViewerProps {
  /** 宿主适配（必填） */
  host: AjDashboardHost;
  /** 匿名分享的访问令牌；不传为后台预览 */
  shareToken?: string;
  /** 大屏编码；不传时取路由 query 的 reportCode */
  reportCode?: string;
  /** 内嵌在宿主页里：拉伸铺满按容器尺寸缩放 */
  embedded?: boolean;
}

/** 设计器属性（见 designer/index.vue）：大屏编码取路由 query 的 reportCode */
export interface AjDashboardDesignerProps {
  /** 宿主适配（必填） */
  host: AjDashboardHost;
}

const entries = import.meta.glob<Component>('./entries/*.vue', {
  import: 'default',
});

function loadEntry<P>(name: 'designer' | 'viewer') {
  const load = entries[`./entries/${name}.vue`];
  if (!load) {
    throw new Error(`AJ 大屏入口缺失：entries/${name}.vue`);
  }
  return load as () => Promise<DefineComponent<P>>;
}

/** 大屏查看器 */
export const AjDashboardViewer = defineAsyncComponent(
  loadEntry<AjDashboardViewerProps>('viewer'),
);

/** 大屏设计器 */
export const AjDashboardDesigner = defineAsyncComponent(
  loadEntry<AjDashboardDesignerProps>('designer'),
);

/**
 * 设计器 JSON 配置项的编辑器（AJ 报表专用的 AjMonacoEditor）：宿主作为 host.jsonEditor 传入；
 * 异步组件，只在设计器打开 JSON 编辑时加载，Monaco 在编辑器渲染时才加载
 */
export const AjDashboardJsonEditor = defineAsyncComponent(
  () => import('./host/json-code-editor.vue'),
);

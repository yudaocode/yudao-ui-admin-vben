import { defineAsyncComponent } from 'vue';

export * from './sql-completion';
export { AJ_MONACO_MODE } from './types';
export type { AjMonacoEditorProps, AjMonacoEditorValidation } from './types';

/**
 * AJ 报表专用的代码编辑器（Monaco）：数据集 SQL / 脚本 / 测试结果、大屏设计器的 JSON 配置项。
 * 异步组件，编辑器渲染时才加载 Monaco 和 worker；列表页、首屏静态引用 @vben/plugins/ajreport 不会带入
 */
export const AjMonacoEditor = defineAsyncComponent(
  () => import('./monaco-editor.vue'),
);

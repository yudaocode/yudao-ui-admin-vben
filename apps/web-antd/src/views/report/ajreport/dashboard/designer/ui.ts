import type { AjDashboardDesignerUi } from '@vben/plugins/ajreport/dashboard';

import DesignerOptionsPanel from './components/designer-options-panel.vue';
import DesignerSidebar from './components/designer-sidebar.vue';
import DesignerToolbar from './components/designer-toolbar.vue';
import ShortcutHelp from './components/shortcut-help.vue';

import './designer.scss';

/**
 * 大屏设计器的界面（ant-design-vue，深色主题见 ./theme.ts），见 @vben/plugins/ajreport/dashboard 的 AjDashboardDesignerUi：
 * 左侧栏、顶部按钮区、右侧配置面板（含各配置项编辑器）、快捷键帮助；只由设计器页面引用，不进查看器的加载块
 */
export const dashboardDesignerUi: AjDashboardDesignerUi = {
  DesignerOptionsPanel,
  DesignerSidebar,
  DesignerToolbar,
  ShortcutHelp,
};

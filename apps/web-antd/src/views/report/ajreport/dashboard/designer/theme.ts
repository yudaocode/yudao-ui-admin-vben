import type { ThemeConfig } from 'ant-design-vue/es/config-provider/context';

import { theme } from 'ant-design-vue';

/**
 * 大屏设计器界面（左侧栏、按钮区、配置面板、快捷键说明）的深色主题（源 assets/styles/screen.scss、index.scss 的 .collapse-input-style 的配色）。
 * 应用根 ConfigProvider 按后台主题显式设置了背景、边框、文字色，这里同名 token 全部重写，
 * 设计器界面的 ConfigProvider 用它包住自身，挂到 body 下的下拉、弹窗、气泡也跟随深色。
 * 画布里的大屏组件不在这层 ConfigProvider 内，与查看器显示一致
 */
export const dashboardDesignerTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    borderRadius: 4,
    colorBgBase: '#1b1e25',
    colorBgContainer: '#263445',
    colorBgElevated: '#1f2d3d',
    colorBgLayout: '#242a30',
    colorBgMask: 'rgba(0, 0, 0, 0.45)',
    colorBorder: '#3f5673',
    colorBorderSecondary: '#3f5673',
    colorPrimary: '#409eff',
    colorInfo: '#409eff',
    colorTextBase: '#bfcbd9',
    controlHeight: 28,
    fontSize: 12,
  },
};

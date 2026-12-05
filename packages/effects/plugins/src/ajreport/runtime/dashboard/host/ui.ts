/**
 * AJ 大屏运行时与宿主界面之间的合同：业务界面边界上由宿主应用（web-antd、web-antdv-next、web-ele）用各自的组件库实现。
 *
 * 分层同 Vue3 源（views/report/ajreport/dashboard）：画布引擎、渲染组件的取数与联动、图表、快照与保存都在运行时里共用一份；
 * 运行时不依赖任何组件库，用到组件库的界面按业务边界交给宿主：
 * - 渲染组件里的交互控件（按钮、输入框、下拉、日期范围、表格分页与导出弹窗）：运行时的渲染组件算好取数、联动、样式，
 *   宿主的界面只按属性显示、把操作作为事件发回（见下面各 Props / 事件说明）；
 * - 整页状态（无权限）、图表点击动作的详情弹窗、通知组件的弹出通知、图片组件的点击预览；
 * - 设计器的左侧栏、顶部按钮区、右侧配置面板（含各配置项编辑器）、快捷键帮助（AjDashboardDesignerUi）。
 * 不做跨组件库的通用按钮、输入框：各宿主按自己的组件库写这些业务界面，目录、职责、交互与 Vue3 源对应。
 */
import type { Component, CSSProperties } from 'vue';

/** 整页状态提示（查看器、设计器的无权限）：status、title、subTitle */
export interface AjDashboardResultProps {
  status: 'error' | 'info' | 'success' | 'warning';
  subTitle?: string;
  title: string;
}

/**
 * 按钮组件的界面（components/widgets/form/widgetButton.vue）。
 * 属性：text 按钮文字、buttonStyle 位置尺寸与配色（已按组件配置算好）；事件：click
 */
export interface AjDashboardWidgetButtonProps {
  buttonStyle: CSSProperties;
  text: string;
}

/**
 * 输入框组件的界面（widgetInput.vue）。
 * 属性：modelValue、placeholder、inputStyle（位置尺寸、背景、文字颜色、字号）；
 * 事件：update:modelValue（输入中）、change（回车或失去焦点，值为当前文字）
 */
export interface AjDashboardWidgetInputProps {
  inputStyle: CSSProperties;
  modelValue: string;
  placeholder: string;
}

/** 下拉组件的选项：value 已转成字符串（下拉）或保持原值（单选按钮） */
export interface AjDashboardWidgetSelectOption {
  label: string;
  value: any;
}

/**
 * 下拉组件的界面（widgetSelect.vue）：mode 为 radio 时显示单选按钮组，select 时显示可搜索、可清空的下拉框。
 * 属性：mode、modelValue、options、placeholder、selectStyle（位置尺寸、背景、文字颜色）；
 * 事件：update:modelValue、change（选中值，清空时为 undefined）
 */
export interface AjDashboardWidgetSelectProps {
  mode: 'radio' | 'select';
  modelValue: any;
  options: AjDashboardWidgetSelectOption[];
  placeholder?: string;
  selectStyle: CSSProperties;
}

/** 日期范围的快捷项：value 返回 [开始, 结束] */
export interface AjDashboardDateShortcut {
  text: string;
  value: () => Date[];
}

/**
 * 时间筛选组件的界面（widgetFormTime.vue）。
 * 属性：modelValue（'' 或 [开始, 结束]，按 valueFormat 格式化的文本）、pickerType（daterange、datetimerange、monthrange）、
 * valueFormat（dayjs 格式）、shortcuts（为空不显示快捷项）、disabledDate、pickerStyle（位置尺寸、背景）；
 * 事件：update:modelValue、change（选中的值，清空时为 null 或 ''，由运行时校验后联动）
 */
export interface AjDashboardWidgetFormTimeProps {
  disabledDate: (date: Date) => boolean;
  modelValue: '' | string[];
  pickerStyle: CSSProperties;
  pickerType: 'daterange' | 'datetimerange' | 'monthrange';
  shortcuts: AjDashboardDateShortcut[];
  valueFormat: string;
}

/**
 * 表格组件的分页（widgetTable.vue 分页栏右侧）：显示共几条、上一页、页码、下一页，最多 5 个页码。
 * 属性：currentPage、pageSize、total、color（分页文字、按钮颜色，同表体文字色）；事件：current-change（页码）
 */
export interface AjDashboardTablePaginationProps {
  color?: string;
  currentPage: number;
  pageSize: number;
  total: number;
}

/** 表格导出的范围说明 */
export interface AjDashboardTableExportSummary {
  /** 共几列 */
  columns: number;
  /** 动态数据分页时为 true：只导出当前页 */
  currentPageOnly: boolean;
  /** 当前页码（currentPageOnly 时显示） */
  pageNo: number;
  /** 要导出的行数 */
  rows: number;
  /** 数据总条数（currentPageOnly 时显示） */
  total: number;
}

/**
 * 表格组件的「导出表格数据」弹窗（预览时右上角「导出」打开）。
 * 属性：open、fileName、format（excel、csv）、exporting（确定按钮加载中）、fullscreen（窄屏全屏）、width、summary；
 * 事件：update:open、update:fileName、update:format、confirm（点「确定导出」，校验和导出由运行时完成）
 */
export interface AjDashboardTableExportDialogProps {
  exporting: boolean;
  fileName: string;
  format: 'csv' | 'excel';
  fullscreen: boolean;
  open: boolean;
  summary: AjDashboardTableExportSummary;
  width: string;
}

/** 渲染组件里的交互控件界面 */
export interface AjDashboardWidgetViews {
  Button: Component;
  FormTime: Component;
  Input: Component;
  Select: Component;
  TableExportDialog: Component;
  TablePagination: Component;
}

/** 通知组件的一条通知（components/widgets/texts/widgetNotification.vue） */
export interface AjDashboardNotifyOptions {
  /** 挂载位置：容器元素全屏时为全屏元素，否则不传（挂到 body） */
  appendTo?: HTMLElement;
  /** 停留时间（毫秒），0 表示不自动关闭 */
  duration: number;
  message: string;
  /** 用户关闭或到时自动关闭后调用 */
  onClose: () => void;
  position: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
  title: string;
  type: 'error' | 'info' | 'success' | 'warning';
}

/** 弹出的通知：close 关闭它（组件卸载时调用） */
export interface AjDashboardNotifyHandle {
  close: () => void;
}

/** 图片组件的点击预览 */
export interface AjDashboardImagePreviewOptions {
  /** 当前显示的图片下标 */
  initialIndex?: number;
  urlList: string[];
}

/** 查看器、设计器共用的宿主界面 */
export interface AjDashboardUi {
  /**
   * 图表点击动作「弹窗」：在本页弹窗里用 iframe 打开地址（已限定为 http、https）。
   * 属性：url（为空时关闭）；事件：update:url（关闭时为 ''）
   */
  ClickActionDialog: Component;
  /** 图片组件的点击预览；返回关闭方法（组件卸载、再次预览时调用） */
  previewImage: (options: AjDashboardImagePreviewOptions) => () => void;
  /** 通知组件弹出一条通知 */
  notify: (options: AjDashboardNotifyOptions) => AjDashboardNotifyHandle;
  /** 整页状态提示，属性见 AjDashboardResultProps */
  Result: Component;
  widgets: AjDashboardWidgetViews;
}

/**
 * 设计器的界面（designer/index.vue 组合它们，状态、画布、保存与撤销都在运行时里）：
 * - DesignerSidebar：左侧「工具栏」「图层」页签。属性 width、widgetTools、layerWidget（v-model）、widgetIndex；
 *   事件 dragStart(code)、dragEnd、update:layerWidget、layerSort、layerClick
 * - DesignerToolbar：顶部按钮区。属性 currentSizeRangeIndex、defaultSizeIndex、scaleNum、importRequest(file)、snapEnabled、
 *   historyItems；事件 save、preview(fit?)、undo、redo、toggleSnap、setSize、export(type)、historyOpen、historyJump、
 *   shortcutHelp；暴露 clearImportFiles()（导入结束后清空已选文件）
 * - DesignerOptionsPanel：右侧配置面板（配置、数据、坐标页签和各配置项编辑器）。属性 activeName（v-model）、
 *   widgetOptions、layerWidget、widgetIndex、widgetParamsConfig、dataPanelOwner；事件 update:activeName、
 *   changed(kind: setup | data | position, value)
 * - ShortcutHelp：快捷键帮助弹窗。属性 modelValue；事件 update:modelValue
 * 设计器的配置项编辑器用到的共享业务逻辑从 @vben/plugins/ajreport/dashboard/designer-shared 取。
 */
export interface AjDashboardDesignerUi {
  DesignerOptionsPanel: Component;
  DesignerSidebar: Component;
  DesignerToolbar: Component;
  ShortcutHelp: Component;
}

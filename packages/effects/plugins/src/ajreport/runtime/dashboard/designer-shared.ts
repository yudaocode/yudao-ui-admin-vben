/**
 * 大屏设计器界面共用的业务逻辑（@vben/plugins/ajreport/dashboard/designer-shared）。
 *
 * 设计器的左侧栏、顶部按钮区、右侧配置面板和各配置项编辑器按宿主的组件库写在宿主应用里（见 host/ui.ts 的
 * AjDashboardDesignerUi），目录、职责同 Vue3 源的 designer/components；它们用到的取数接口、权限、提示、
 * 联动与字段映射、表格列与条件、快捷键清单、撤销历史等业务逻辑从这里取，与运行时用的是同一份，不在宿主里另写。
 * 这里只转出业务逻辑和不依赖组件库的小部件（Icon、JSON 编辑器），不包装组件库的控件。
 */
export type { AjFieldMappingItem } from './components/core/data/field-mapping';
export {
  FIELD_MAPPING_CHART_TYPES,
  normalizeFieldMapping,
} from './components/core/data/field-mapping';
export { getOneConfigByCode } from './components/core/linkage/linkage-logic';
export { nameMap } from './components/core/maps/world-name-map';
export { AJ_TABLE_CONDITION_OPERATOR_OPTIONS } from './components/widgets/texts/table-condition';
export {
  AJ_TABLE_COLUMN_DISPLAY_TYPE,
  AJ_TABLE_COLUMN_DISPLAY_TYPE_OPTIONS,
} from './components/widgets/texts/table-html';
export { PENDING_DATA_APPLIERS_KEY } from './designer/composables/use-persist';
export { default as dictData } from './designer/utils/chart-properties';
export type { HistoryItem } from './designer/utils/revoke';
export { Revoke } from './designer/utils/revoke';
export { getShortcutHelp, isMacPlatform } from './designer/utils/shortcuts';
export * as DashboardApi from './host/api';
export { JsonEditor } from './host/components';
export { checkPermi, vHasPermi } from './host/permission';
export { useUpload } from './host/upload';
export { default as Icon } from './shims/icon.vue';
export { isEmpty } from './shims/is';
export { cloneDeep } from './shims/lodash';
export { useMessage } from './shims/message';
export {
  AJ_DASHBOARD_EXPORT_TYPE,
  AJ_DASHBOARD_FIT_OPTIONS,
} from './utils/constants';

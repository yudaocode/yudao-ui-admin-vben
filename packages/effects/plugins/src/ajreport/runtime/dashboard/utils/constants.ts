/**
 * 源工程 @/views/report/ajreport/utils/constants 里大屏运行时用到的常量：
 * 已在 @vben/plugins/ajreport 共用常量里的直接转出，源里只有大屏用到的放这里
 */
export {
  AJ_DASHBOARD_EXPORT_TYPE,
  AJ_DASHBOARD_FIT_MODE,
  AJ_DASHBOARD_FIT_OPTIONS,
  AJ_DASHBOARD_FIT_QUERY,
  AJ_SHARE_LINK_INVALID_CODE,
  isAjDashboardFitMode,
  parseAjDashboardFitQuery,
  toAjDashboardFitQuery,
} from '../../../constants';
export type { AjDashboardFitMode } from '../../../constants';

/** 表格是否开启分页 */
export const isAjPageEnabled = (value: unknown): boolean =>
  value === true || value === 1 || value === 'true' || value === '1';

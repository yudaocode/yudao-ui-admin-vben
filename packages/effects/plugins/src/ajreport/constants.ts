/**
 * AJ 报表（大屏、数据报表、打印模板、分享）跨 Vben 变体共用的常量与纯函数。
 *
 * 与组件库无关：web-antd、web-ele、web-antdv-next 等应用共用；数据源、数据集的常量不在这里。
 * 报表类型、分享有效期的下拉与展示走宿主字典（DICT_TYPE.REPORT_AJ_REPORT_TYPE 等），这里只保留页面分支判断用到的取值。
 */

/** 报表类型取值，与后端 AjReportTypeEnum 一致 */
export const AJ_REPORT_TYPE = {
  DASHBOARD: 'screen',
  EXCEL: 'excel',
  WORD: 'word',
  PDF: 'pdf',
  PRINT: 'print',
} as const;

/** 数据报表（文档域）可新建的类型：Excel、Word、PDF */
export const AJ_DOCUMENT_TYPES: string[] = [
  AJ_REPORT_TYPE.EXCEL,
  AJ_REPORT_TYPE.WORD,
  AJ_REPORT_TYPE.PDF,
];

/** 可见范围，与后端一致：0 全部；1 指定用户、角色（创建人始终可见） */
export const AJ_VIEW_SCOPE = { ALL: 0, SPECIFIED: 1 } as const;

/** 编码类字段允许的字符：英文字母、数字、下划线（大屏、数据报表） */
export const AJ_CODE_PATTERN = /^\w+$/;

/** 打印模板编码允许的字符：字母、数字、下划线、点、短横线 */
export const AJ_PRINT_CODE_PATTERN = /^[\w.-]+$/;

/**
 * 大屏 ZIP 导出方式（接口参数 showDataSet），与后端 AjDashboardExportTypeEnum 一致：
 * 2 是完整包，附带数据集定义 dataset.json，需要数据集查询权限
 */
export const AJ_DASHBOARD_EXPORT_TYPE = {
  STATIC: 0,
  DYNAMIC: 1,
  WITH_DATA_SET: 2,
} as const;

/** 大屏查看器适配方式的查询参数名：只覆盖本次查看、不保存 */
export const AJ_DASHBOARD_FIT_QUERY = 'ajDashboardFit';
/** 大屏查看器的适配方式，与后端 AjDashboardFitModeEnum 一致 */
export const AJ_DASHBOARD_FIT_MODE = {
  CONTAIN: 1,
  WIDTH: 2,
  HEIGHT: 3,
  FILL: 4,
  FLUID: 5,
} as const;
export type AjDashboardFitMode =
  (typeof AJ_DASHBOARD_FIT_MODE)[keyof typeof AJ_DASHBOARD_FIT_MODE];
/** 适配方式的选项；query 是查询参数 ajDashboardFit 的取值 */
export const AJ_DASHBOARD_FIT_OPTIONS: {
  code: AjDashboardFitMode;
  name: string;
  query: string;
  tip: string;
}[] = [
  {
    code: 1,
    query: 'contain',
    name: '等比居中',
    tip: '宽高同比缩放，整屏完整显示在窗口内',
  },
  {
    code: 2,
    query: 'width',
    name: '定宽滚动',
    tip: '按窗口宽度缩放，高度超出时上下滚动',
  },
  {
    code: 3,
    query: 'height',
    name: '定高滚动',
    tip: '按窗口高度缩放，宽度超出时左右滚动',
  },
  {
    code: 4,
    query: 'fill',
    name: '拉伸铺满',
    tip: '宽、高分别铺满窗口，可能拉伸',
  },
  {
    code: 5,
    query: 'fluid',
    name: '宽度自适应',
    tip: '组件宽度随窗口伸缩，高度和字号不变，高度超出时上下滚动',
  },
];
/** 是否合法的适配方式；不合法（含空值）时调用方按等比居中处理 */
export function isAjDashboardFitMode(
  value: unknown,
): value is AjDashboardFitMode {
  return AJ_DASHBOARD_FIT_OPTIONS.some((option) => option.code === value);
}
/** 查询参数 ajDashboardFit 的取值转适配方式；不认识时返回 undefined */
export function parseAjDashboardFitQuery(
  value: unknown,
): AjDashboardFitMode | undefined {
  return AJ_DASHBOARD_FIT_OPTIONS.find((option) => option.query === value)
    ?.code;
}
/** 适配方式转查询参数 ajDashboardFit 的取值；不合法时返回 undefined */
export function toAjDashboardFitQuery(mode: unknown): string | undefined {
  return AJ_DASHBOARD_FIT_OPTIONS.find((option) => option.code === mode)?.query;
}

/** Excel 报表导出类型，同后端 AjExcelExportTypeEnum */
export const AJ_EXCEL_EXPORT_TYPE = {
  EXCEL: 'excel',
  PDF: 'pdf',
  WORD: 'word',
} as const;

/** 分享链接已失效的错误码（后端 AJ_SHARE_LINK_INVALID）：令牌失效、分享撤销、过期统一返回 */
export const AJ_SHARE_LINK_INVALID_CODE = '1003002191';

/** 续期遇到临时错误时最多重试的次数 */
export const AJ_SHARE_TOKEN_MAX_RETRY = 3;

/**
 * 分享访问令牌的续期延迟（毫秒）：按实际剩余时间提前续期，剩余再短也在到期前发出。
 * 提前量为剩余时间的 20%，限制在 1 ~ 60 秒；且至少等剩余时间的一半，避免临近到期时连续请求
 *
 * @param remainMs 令牌剩余毫秒数；不大于 0 时立即续期（服务端会判断是否已失效）
 */
export function getShareTokenRefreshDelay(remainMs: number) {
  if (!(remainMs > 0)) {
    return 0;
  }
  const lead = Math.min(60 * 1000, Math.max(1000, Math.floor(remainMs * 0.2)));
  return Math.max(remainMs - lead, Math.floor(remainMs / 2));
}

/**
 * 续期遇到临时错误时的重试延迟（毫秒）：令牌到期前重试，间隔取剩余时间的一半、最多 15 秒
 *
 * @param remainMs 令牌剩余毫秒数
 * @return 令牌已到期时返回 -1，表示不再重试
 */
export function getShareTokenRetryDelay(remainMs: number) {
  if (!(remainMs > 0)) {
    return -1;
  }
  return Math.min(15 * 1000, Math.floor(remainMs / 2));
}

/**
 * 分享链接转当前站点的完整地址：后端只存应用内路径 /report/aj/share-link/{编码}，
 * 按宿主路由的部署路径（VITE_BASE）解析，换域名、子路径部署后复制出的地址随之变化
 *
 * @param resolveHref 宿主路由把应用内路径解析成 href，例如 (path) => router.resolve(path).href
 */
export function resolveShareUrl(
  resolveHref: (path: string) => string,
  url: string | undefined,
) {
  return url ? window.location.origin + resolveHref(url) : '';
}

/** 权限码 */
export const AJ_PERMISSION = {
  // 文档域：Excel、Word、PDF 共用一组权限
  DOCUMENT: {
    query: 'report:aj:document:query',
    create: 'report:aj:document:create',
    update: 'report:aj:document:update',
    delete: 'report:aj:document:delete',
    design: 'report:aj:document:design',
    share: 'report:aj:document:share',
  },
  // 大屏域
  DASHBOARD: {
    query: 'report:aj:dashboard:query',
    create: 'report:aj:dashboard:create',
    update: 'report:aj:dashboard:update',
    delete: 'report:aj:dashboard:delete',
    design: 'report:aj:dashboard:design',
    export: 'report:aj:dashboard:export',
    import: 'report:aj:dashboard:import',
    share: 'report:aj:dashboard:share',
  },
  // 打印域
  PRINT: {
    query: 'report:aj:print:query',
    create: 'report:aj:print:create',
    update: 'report:aj:print:update',
    delete: 'report:aj:print:delete',
    design: 'report:aj:print:design',
    share: 'report:aj:print:share',
  },
  // 分享管理
  SHARE: {
    query: 'report:aj:share:query',
    delay: 'report:aj:share:delay',
    delete: 'report:aj:share:delete',
  },
} as const;

/** 按报表类型取查看、设计、分享的权限码（Excel、Word、PDF 归文档域，大屏归大屏域，打印模板归打印域） */
export function getReportPermission(
  reportType: string | undefined,
  action: 'design' | 'query' | 'share',
): string {
  if (reportType && AJ_DOCUMENT_TYPES.includes(reportType)) {
    return AJ_PERMISSION.DOCUMENT[action];
  }
  if (reportType === AJ_REPORT_TYPE.PRINT) {
    return AJ_PERMISSION.PRINT[action];
  }
  return AJ_PERMISSION.DASHBOARD[action];
}

/** 预览、设计页面 */
export type AjReportPage = 'designer' | 'viewer';

/**
 * 预览、设计页面的路由路径（与 Vue3 源的静态路由一致）。
 * 打印模板的预览、设计器路由用 id 作查询参数，其余用 reportCode
 */
export function getReportPagePath(
  reportType: string | undefined,
  page: AjReportPage,
) {
  if (reportType === AJ_REPORT_TYPE.PRINT) {
    return `/report/aj/print/${page}`;
  }
  // 数据报表（Excel、Word、PDF）的页面都在 /report/aj/document 下，按类型分子路径
  if (reportType && AJ_DOCUMENT_TYPES.includes(reportType)) {
    return `/report/aj/document/${reportType}/${page}`;
  }
  return `/report/aj/dashboard/${page}`;
}

/** 预览、设计页面的路由名（与 Vue3 源一致）：宿主用 router.hasRoute 判断该页面是否已迁移，未迁移的入口不显示 */
export function getReportPageRouteName(
  reportType: string | undefined,
  page: AjReportPage,
) {
  const suffix = page === 'viewer' ? 'Viewer' : 'Designer';
  switch (reportType) {
    case AJ_REPORT_TYPE.EXCEL: {
      return `ReportAjExcel${suffix}`;
    }
    case AJ_REPORT_TYPE.PDF: {
      return `ReportAjPdf${suffix}`;
    }
    case AJ_REPORT_TYPE.PRINT: {
      return `ReportAjPrint${suffix}`;
    }
    case AJ_REPORT_TYPE.WORD: {
      return `ReportAjWord${suffix}`;
    }
    default: {
      return `ReportAjDashboard${suffix}`;
    }
  }
}

/** 匿名分享页的路由名：凭分享自身的访问令牌打开，与后台登录无关 */
export const AJ_SHARE_LINK_ROUTE_NAME = 'ReportAjShareLink';

/** Excel 查询参数的输入类型 */
export const AJ_EXCEL_PARAM_TYPE = {
  TEXT: 'text',
  NUMBER: 'number',
  DATE: 'date',
  DATETIME: 'datetime',
  SELECT: 'select',
} as const;

/** Excel 查看设置：展示分页的每页行数选项，第一个为默认 */
export const AJ_EXCEL_PAGE_SIZES = [50, 20, 100, 200, 500];

/** Excel 查看设置：导出、打印的 A4 纸张方向 */
export const AJ_EXCEL_PAGE_ORIENTATION = {
  PORTRAIT: 'portrait',
  LANDSCAPE: 'landscape',
} as const;

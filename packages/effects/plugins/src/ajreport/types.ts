/**
 * AJ 报表跨 Vben 变体共用的类型：大屏设计内容、组件取数，以及匿名分享接口的请求与响应。
 * 管理端接口的其余类型在各应用的 api/report/ajreport 下，按 Vben 的 namespace 写法定义。
 */

/** 大屏组件的值：内容由设计器决定，后端按 JSON 原样存取 */
export interface AjDashboardWidgetValueVO {
  [key: string]: any; // 设计器自有的字段，原样保存
  collapse?: Record<string, any>;
  data?: Record<string, any>;
  position?: Record<string, any>;
  setup?: Record<string, any>;
}

/** 大屏组件 */
export interface AjDashboardWidgetVO {
  options?: Record<string, any>;
  type: string; // 组件编码，如 widget-barchart
  value: AjDashboardWidgetValueVO;
}

/** 大屏属性 */
export interface AjDashboardVO {
  backgroundColor?: string;
  backgroundImageUrl?: string;
  fitMode?: number; // 适配方式，见 AJ_DASHBOARD_FIT_MODE；读到为空（旧数据）时查看器按等比居中
  height?: number;
  presetLine?: string;
  refreshSeconds?: number;
  title?: string;
  width?: number;
}

/** 大屏设计内容：保存请求的 content、详情的 content 都是它的 JSON 串，后端原样存取 */
export interface AjDashboardContentVO {
  dashboard: AjDashboardVO;
  widgets: AjDashboardWidgetVO[];
}

/** 大屏设计详情（读设计、后台预览、匿名分享共用） */
export interface AjDashboardDesignRespVO {
  content?: string; // 设计内容 JSON 串（AjDashboardContentVO）；还没保存过设计时为空
  reportCode?: string;
  reportId?: number; // 报表编号：报表不存在时为空，此时不能保存
  version?: number; // 报表版本号：报表存在时必返回，0 是合法值
}

/** 组件取数请求 */
export interface AjDashboardGetDataReqVO {
  chartProperties?: Record<string, string>;
  chartType?: string;
  contextData?: Record<string, any>;
  dataTimeFormat?: string;
  fieldMapping?: { alias: string; field: string }[]; // 字段显示名映射：只在前端使用，不发给服务端
  particles?: string;
  reportCode?: string; // 当前大屏编码：登录态取数必带，匿名分享不带
  setCode: string;
  timeLineFiled?: string;
  timeLineFormat?: string;
  times?: number[]; // 时间轴的时间区间 [起点, 终点]
  timeUnit?: number;
}

/** 取数结果：每行是字段名到值的映射 */
export type AjDashboardDataRespVO = Record<string, any>[];

/** 表格分页取数结果 */
export interface AjDashboardDataPageRespVO {
  list: AjDashboardDataRespVO;
  total: number;
}

/** 分享信息：只有渲染入口需要的字段 */
export interface AjShareInfoRespVO {
  passwordRequired: boolean; // 是否需要分享码
  reportName: string; // 报表名称
  reportType: string; // 报表类型：screen、excel、word、pdf、print
}

/** 访问令牌 */
export interface AjShareVerifyRespVO {
  accessToken: string; // 访问令牌
  expiresIn: number; // 有效秒数
}

/** 匿名数据报表：只含可公开的字段，不含编号、版本号、审计字段 */
export interface AjShareDocumentRespVO {
  content?: string; // Excel 为工作簿快照；Word、PDF 只在预览时返回
  reportCode?: string; // 仅 Excel 报表
  reportName?: string; // 报表名称
  reportType?: string; // 报表类型：excel、word、pdf
  setCodes?: string[]; // 数据集编码：仅 Excel 报表
  setParam?: string; // 查询参数 JSON：仅 Excel 报表，返回时才显示查询表单
}

/** 匿名数据报表预览、导出、打印请求：报表与数据范围以库里保存的为准 */
export interface AjShareDocumentReqVO {
  exportType?: string; // 导出类型：Excel 报表导出必填，见 AJ_EXCEL_EXPORT_TYPE；Word、PDF 不传
  setParam?: string; // 查询参数 JSON
}

/** 匿名打印模板：不含模板编号、版本号 */
export interface AjSharePrintRespVO {
  content?: string; // 模板 JSON：{ paper, template }
  dataSetBound?: boolean; // 是否关联了数据集：false 时不需要取数
  reportName?: string; // 模板名称
  reportType?: string; // 固定 print
}

/** 匿名打印取数请求：数据集以库里保存的关联为准 */
export interface AjSharePrintReqVO {
  setParam?: string; // 查询参数 JSON：只接受数据集声明过的参数
}

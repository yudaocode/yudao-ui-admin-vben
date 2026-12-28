/**
 * Excel、Word、PDF 设计器共用的纯业务逻辑：与组件库、具体应用的接口无关，各 Vben 变体共用。
 * 数据集类型只要求用到的字段（结构类型），应用按自己的接口类型收窄（见各应用 designer-shared.ts）
 */

/** 设计器用到的数据集字段：编码、名称及查询参数的示例值 */
export interface AjDataSetLike {
  code: string;
  name?: string;
  description?: string;
  sampleFields?: string[];
  dataSetParams?: { name: string; sampleValue?: any }[];
}

/** 已加入的数据集；unavailable 表示已登记但不在可选列表（已停用或不可选），只保留绑定，不加载字段与参数 */
export type AjBoundDataSet<T extends AjDataSetLike = AjDataSetLike> = T & {
  unavailable?: boolean;
};

/** 导入、导出的处理方式 */
export const AJ_IO_MODE = {
  SERVER: 'server', // 服务端处理
  BROWSER: 'browser', // 浏览器处理
} as const;

export const AJ_DATA_SET_COLUMNS = [
  { title: '数据集名称', dataIndex: 'name', width: 140 },
  { title: '数据集描述', dataIndex: 'description', width: 180 },
  { title: '数据集编码', dataIndex: 'code', ellipsis: true },
]; // 数据集管理弹窗的表格列（dataIndex 同时作为各组件库表格的列键）

/** 字段占位符：#{数据集编码.字段} */
export function ajFieldToken(setCode: string, field: string) {
  return `#{${setCode}.${field.trim()}}`;
}

/** 宿主已提示的接口错误不再提示；浏览器解析、表格或文档未就绪等本地错误由页面提示（Vben 的业务错误是已提示的普通对象，网络错误是 AxiosError） */
export function isAjLocalError(error: unknown): error is Error {
  return (
    error instanceof Error &&
    !(error as { isAxiosError?: boolean }).isAxiosError
  );
}

/** 解析库里保存的查询参数；不是 JSON 对象时按空处理 */
export function parseAjSetParam(setParam?: string): Record<string, any> {
  try {
    const value = setParam ? JSON.parse(setParam) : {};
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value
      : {};
  } catch {
    return {};
  }
}

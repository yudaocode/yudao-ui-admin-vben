import type { AjBoundDataSet } from '@vben/plugins/ajreport/runtime';

import type { ReportAjDataSetApi } from '#/api/report/ajreport/dataset';

/**
 * Excel 设计器的纯业务逻辑在公共运行时（@vben/plugins/ajreport/runtime 的 designer/），各 Vben 变体共用；
 * 这里只按本应用的数据集接口类型收窄，并沿用页面里的名称
 */
export {
  buildAjExcelSetParams as buildSetParams,
  AJ_DATA_SET_COLUMNS as DATA_SET_COLUMNS,
  ajFieldToken as fieldToken,
  findAjMergedLayoutCell as findMergedLayoutCell,
  parseAjSetParam as parseSetParam,
  isAjLocalError as shouldNotify,
} from '@vben/plugins/ajreport/runtime';

/** 已加入的数据集；unavailable 表示已登记但不在可选列表（已停用或不可选），只保留绑定，不加载字段与参数 */
export type BoundDataSet = AjBoundDataSet<ReportAjDataSetApi.DataSetByCode>;

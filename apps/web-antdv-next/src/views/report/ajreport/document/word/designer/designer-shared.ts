import type { AjBoundDataSet } from '@vben/plugins/ajreport/runtime';

import type { ReportAjDataSetApi } from '#/api/report/ajreport/dataset';

import { h } from 'vue';

import { alert } from '@vben/common-ui';

/**
 * Word（及 PDF）设计器的纯业务逻辑在公共运行时（@vben/plugins/ajreport/runtime 的 designer/），各 Vben 变体共用；
 * 这里只按本应用的数据集接口类型收窄、沿用页面里的名称，并放与弹窗相关的提示
 */
export {
  buildAjWordRowLoopConfig as buildRowLoopConfig,
  buildAjWordSetParams as buildSetParams,
  AJ_DATA_SET_COLUMNS as DATA_SET_COLUMNS,
  ajFieldToken as fieldToken,
  fillAjWordRowForm as fillRowForm,
  getAjWordRowDataSetOptions as getRowDataSetOptions,
  AJ_IO_MODE as IO_MODE,
  parseAjSetParam as parseSetParam,
  isAjLocalError as shouldNotify,
} from '@vben/plugins/ajreport/runtime';
export type { AjWordRowForm as RowForm } from '@vben/plugins/ajreport/runtime';

/** 已加入的数据集；unavailable 表示已登记但不在可选列表（已停用或不可选），只保留绑定，不加载字段与参数 */
export type BoundDataSet = AjBoundDataSet<ReportAjDataSetApi.DataSetByCode>;

/** 导入后列出不保留的元素（逐条文字节点，不按 HTML 解析） */
export function showImportWarnings(
  via: string,
  warnings: { message: string }[],
) {
  alert({
    title: `已导入（${via}），以下元素不保留或已降级，点保存才写库`,
    content: () =>
      h(
        'div',
        warnings.map((item) => h('div', `· ${item.message}`)),
      ),
  }).catch(() => {});
}

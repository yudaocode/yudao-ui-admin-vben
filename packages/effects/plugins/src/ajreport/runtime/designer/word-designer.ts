import type {
  AjWordActiveRow,
  AjWordEmptyStrategy,
  AjWordRowLoop,
} from '../univer/univer-docs';
import type { AjBoundDataSet } from './designer-common';

/** Word 设计器的行设置表单 */
export interface AjWordRowForm {
  enabled: boolean;
  listKey: string;
  emptyStrategy: AjWordEmptyStrategy;
  emptyPlaceholderText: string;
  repeatHeaderRow: boolean;
}

/** 保存用的查询参数：不可选的数据集原样带回保存的参数；其余同 Excel 报表，参数默认值用数据集的示例值 */
export function buildAjWordSetParams(
  dataSet: AjBoundDataSet[],
  savedSetParam: Record<string, any>,
) {
  const setParams: Record<string, Record<string, any>> = {};
  for (const item of dataSet) {
    if (item.unavailable) {
      if (savedSetParam[item.code] !== undefined) {
        setParams[item.code] = savedSetParam[item.code];
      }
    } else if (item.dataSetParams?.length) {
      setParams[item.code] = Object.fromEntries(
        item.dataSetParams.map((param) => [param.name, param.sampleValue]),
      );
    }
  }
  return setParams;
}

/** 明细行可选的数据集：行内字段引用的数据集在前，其余已加入的数据集在后 */
export function getAjWordRowDataSetOptions(
  activeRow: AjWordActiveRow | null,
  dataSet: AjBoundDataSet[],
  listKey: string,
) {
  const codes = [...(activeRow?.setCodes ?? [])];
  for (const item of dataSet) {
    if (!codes.includes(item.code)) {
      codes.push(item.code);
    }
  }
  if (listKey && !codes.includes(listKey)) {
    codes.push(listKey);
  }
  return codes;
}

/** 光标移到表格行时，按该行的明细行配置回填行设置表单 */
export function fillAjWordRowForm(
  rowForm: AjWordRowForm,
  row: AjWordActiveRow,
  dataSet: AjBoundDataSet[],
) {
  const loop = row.loop;
  rowForm.enabled = !!loop;
  rowForm.listKey = loop?.listKey || row.setCodes[0] || dataSet[0]?.code || '';
  rowForm.emptyStrategy = loop?.emptyStrategy || 'keep-blank';
  rowForm.emptyPlaceholderText = loop?.emptyPlaceholderText || '';
  rowForm.repeatHeaderRow = loop ? loop.repeatHeaderRow !== false : true;
}

/** 行设置表单转明细行配置；关闭时为 null（清除） */
export function buildAjWordRowLoopConfig(
  rowForm: AjWordRowForm,
  row: AjWordActiveRow,
): AjWordRowLoop | null {
  if (!rowForm.enabled) {
    return null;
  }
  return {
    listKey: rowForm.listKey,
    repeatHeaderRow: row.rowIndex > 0 && rowForm.repeatHeaderRow,
    emptyStrategy: rowForm.emptyStrategy,
    emptyPlaceholderText:
      rowForm.emptyStrategy === 'placeholder'
        ? rowForm.emptyPlaceholderText.trim() || undefined
        : undefined,
  };
}

import type { AjExcelViewConfig } from '../univer/view-config';
import type { AjBoundDataSet } from './designer-common';

import { rangeText } from '../univer/excel-chart';

/**
 * 保存用的查询参数：不可选的数据集原样带回保存的参数；
 * 查看设置里填了默认值的参数用默认值，其余同旧报表用数据集的示例值
 */
export function buildAjExcelSetParams(
  dataSet: AjBoundDataSet[],
  savedSetParam: Record<string, any>,
  viewConfig: AjExcelViewConfig,
) {
  const setParams: Record<string, Record<string, any>> = {};
  for (const item of dataSet) {
    if (item.unavailable) {
      // 不可选的数据集：保存的查询参数原样带回
      if (savedSetParam[item.code] !== undefined) {
        setParams[item.code] = savedSetParam[item.code];
      }
    } else if (item.dataSetParams?.length) {
      setParams[item.code] = Object.fromEntries(
        item.dataSetParams.map((param) => [
          param.name,
          viewConfig.params?.[item.code]?.[param.name]?.defaultValue ??
            param.sampleValue,
        ]),
      );
    }
  }
  return setParams;
}

/**
 * 找出设置了横向扩展或分组的合并动态单元格，返回「工作表 单元格」，没有时返回 undefined。
 * 合并区域里的每一格都查：左上角之外被盖住的格也可能留有内容（如导入、迁移来的模板），同旧设计器对带合并信息的单元格逐个检查
 */
export function findAjMergedLayoutCell(
  snapshot: Record<string, any>,
): string | undefined {
  for (const sheetId of snapshot.sheetOrder ?? []) {
    const sheet = snapshot.sheets?.[sheetId];
    for (const merge of sheet?.mergeData ?? []) {
      // 只看有内容的行、列，整行整列的合并也不会逐格空转
      for (const r of Object.keys(sheet.cellData ?? {})) {
        if (Number(r) < merge.startRow || Number(r) > merge.endRow) {
          continue;
        }
        for (const c of Object.keys(sheet.cellData[r] ?? {})) {
          if (Number(c) < merge.startColumn || Number(c) > merge.endColumn) {
            continue;
          }
          const cell = sheet.cellData[r][c];
          if (!cell || !String(cell.v ?? '').includes('#{')) {
            continue;
          }
          if (
            cell.custom?.expand === 'h' ||
            String(cell.custom?.group) === '1'
          ) {
            return `工作表「${sheet.name}」的 ${rangeText({ row: [Number(r), Number(r)], column: [Number(c), Number(c)] })}`;
          }
        }
      }
    }
  }
  return undefined;
}

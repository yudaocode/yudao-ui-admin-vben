import type { AjExcelChartFrame } from '@vben/plugins/ajreport/runtime';

import { useAjExcelChart } from '@vben/plugins/ajreport/runtime';

import { ElMessage } from 'element-plus';

/** 图表操作用到的表格（经典设计器的 AjUniverSheet、工作台的 AjUniverSheetWorkbench 都满足） */
export type ChartFrame = AjExcelChartFrame;

/**
 * 图表的插入、设置：逻辑在公共运行时（useAjExcelChart），各 Vben 变体共用；这里接上本应用的消息提示
 */
export function useExcelChart(
  getFrame: () => ChartFrame | undefined,
  hooks: { onSelect?: () => void; onUnselect?: () => void } = {},
) {
  return useAjExcelChart(
    getFrame,
    {
      error: (text) => ElMessage.error(text),
      warning: (text) => ElMessage.warning(text),
    },
    hooks,
  );
}

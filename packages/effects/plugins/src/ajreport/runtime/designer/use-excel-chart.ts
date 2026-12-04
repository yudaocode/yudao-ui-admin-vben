import type { AjExcelChart, UniverHandle } from '../univer/univer-runtime';

import { ref } from 'vue';

import {
  createChartOptions,
  newChartId,
  rangeText,
  refreshChartOptions,
} from '../univer/excel-chart';
import { blankChartData, readSeriesChartData } from '../univer/xlsx-native';

/** 图表操作用到的表格（经典设计器的 AjUniverSheet、工作台的 AjUniverSheetWorkbench 都满足） */
export type AjExcelChartFrame = Pick<
  UniverHandle,
  | 'addChart'
  | 'getRangeValues'
  | 'getSelectionRange'
  | 'listCharts'
  | 'removeChart'
  | 'updateChart'
> & { getSnapshot: () => Record<string, any> };

/** 图表操作的提示：由各组件库的消息组件实现 */
export interface AjExcelChartNotify {
  error: (message: string) => void;
  warning: (message: string) => void;
}

/**
 * ========== 图表（上游跟进 AF.24：原图表插件的插入、设置换引擎后重做，图表设置的结构不变） ==========
 * 经典设计器与工作台设计器共用；选中图表、取消选中时通知页面（切换右侧页签、收起属性面板等由页面处理）
 */
export function useAjExcelChart(
  getFrame: () => AjExcelChartFrame | undefined,
  notify: AjExcelChartNotify,
  hooks: { onSelect?: () => void; onUnselect?: () => void } = {},
) {
  // 当前选中的图表（点击表格里的图表选中）；没有选中时不显示图表设置
  const currentChart = ref<AjExcelChart | null>(null);

  /** 数据区域各单元格的值与显示文本，作为图表的 chartData */
  function readChartData(
    sheetId: string,
    range: { column: [number, number]; row: [number, number] },
  ) {
    return getFrame()!.getRangeValues(sheetId, {
      row: [range.row[0], range.row[1]],
      column: [range.column[0], range.column[1]],
    });
  }

  /** 插入图表：以当前选区为数据区域，默认折线图，放在选区右侧 */
  function insertChart() {
    const selection = getFrame()?.getSelectionRange();
    if (!selection) {
      notify.warning('请先在表格里选中图表的数据区域');
      return;
    }
    const id = newChartId();
    const range = { row: selection.row, column: selection.column };
    const chart: AjExcelChart = {
      chart_id: id,
      sheetIndex: selection.sheetId,
      needRangeShow: false,
      chartOptions: createChartOptions(
        id,
        'echarts|line|default',
        readChartData(selection.sheetId, range),
        [range],
        rangeText(range),
      ),
    };
    // 位置：数据区域右边隔一列，按默认列宽行高估算；之后可以在表格里拖动、缩放
    const box = {
      left: (selection.column[1] + 2) * 74,
      top: Math.max(selection.row[0], 1) * 20,
      width: 400,
      height: 250,
    };
    if (!getFrame()!.addChart(chart, box)) {
      notify.error('插入图表失败');
      return;
    }
    currentChart.value = chart;
    hooks.onSelect?.();
  }

  /** 点击表格里的图表：右侧显示它的设置 */
  function selectChart(chartId: string) {
    const found = getFrame()
      ?.listCharts()
      .find((item) => item.id === chartId);
    if (!found) {
      return;
    }
    currentChart.value = found.chart;
    hooks.onSelect?.();
  }

  /** 图表设置有修改：写回表格里的图表 */
  function updateCurrentChart(chartOptions: Record<string, any>) {
    if (!currentChart.value) {
      return;
    }
    const chart = { ...currentChart.value, chartOptions };
    if (getFrame()?.updateChart(chart.chart_id, chart)) {
      currentChart.value = chart;
    }
  }

  /** 把当前选区设为当前图表的数据区域，标题行列重新识别 */
  function useSelectionAsChartRange() {
    const selection = getFrame()?.getSelectionRange();
    if (!currentChart.value || !selection) {
      notify.warning('请先在表格里选中数据区域');
      return;
    }
    // 图表的数据区域只能在图表所在的工作表里（同旧设计器；数据区域只记行列，预览、导出都按图表所在的工作表取数）：
    // 选区在别的工作表时明确拒绝，图表不变
    const chartId = currentChart.value.chart_id;
    const chartSheetId = getFrame()
      ?.listCharts()
      .find((item) => item.id === chartId)?.sheetId;
    if (chartSheetId !== selection.sheetId) {
      notify.warning(
        '图表的数据区域只能选图表所在工作表里的单元格，请切回图表所在的工作表选好区域后再点「取当前选区」',
      );
      return;
    }
    // 导入的显式系列（seriesRefs）随之换成这块数据区域
    const range = { row: selection.row, column: selection.column };
    updateCurrentChart(
      refreshChartOptions(
        {
          ...currentChart.value.chartOptions,
          chartData: readChartData(selection.sheetId, range),
          rangeArray: [range],
          rangeTxt: rangeText(range),
          seriesRefs: undefined,
        },
        true,
      ),
    );
  }

  /** 删除当前选中的图表 */
  function removeCurrentChart() {
    if (!currentChart.value) {
      return;
    }
    getFrame()?.removeChart(currentChart.value.chart_id);
    currentChart.value = null;
    hooks.onUnselect?.();
  }

  /**
   * 各图表的 chartData 按数据区域当前的单元格内容刷新（保存前调用），图表随之重画；
   * 显式系列（导入的跨工作表图表，见运行时 xlsx-native.ts 的 seriesRefs）按引用从当前工作簿取，引用失效时提示并清空数据点（保留系列名），不保存旧的数据，同后端预览
   */
  function syncChartData() {
    const frame = getFrame();
    let snapshot: null | Record<string, any> = null;
    for (const item of frame?.listCharts() ?? []) {
      const options = item.chart.chartOptions;
      const range = options?.rangeArray?.[0];
      let chartData: any[][];
      if (options?.seriesRefs) {
        snapshot ??= frame!.getSnapshot();
        const data = readSeriesChartData(snapshot, options.seriesRefs);
        if (typeof data === 'string') {
          notify.warning(
            `有图表的系列引用失效（${data}），已清空图表数据，请重新选择数据区域`,
          );
          chartData = blankChartData(options.chartData ?? []);
        } else {
          chartData = data;
        }
      } else if (range?.row && range?.column) {
        chartData = readChartData(item.sheetId, range);
      } else {
        continue;
      }
      if (
        JSON.stringify(chartData) ===
        JSON.stringify(item.chart.chartOptions.chartData)
      ) {
        continue;
      }
      const chart = {
        ...item.chart,
        chartOptions: refreshChartOptions({
          ...item.chart.chartOptions,
          chartData,
        }),
      };
      frame!.updateChart(item.id, chart);
      if (currentChart.value?.chart_id === item.id) {
        currentChart.value = chart;
      }
    }
  }

  return {
    currentChart,
    insertChart,
    removeCurrentChart,
    selectChart,
    syncChartData,
    updateCurrentChart,
    useSelectionAsChartRange,
  };
}

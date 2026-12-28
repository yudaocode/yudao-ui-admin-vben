/** 图例配置 */
function getLegend(extra: Record<string, any> = {}) {
  return {
    top: 10,
    ...extra,
  };
}

/** 网格配置 */
function getGrid(extra: Record<string, any> = {}) {
  return {
    left: 20,
    right: 20,
    bottom: 20,
    containLabel: true,
    ...extra,
  };
}

/** 坐标轴提示框配置 */
function getTooltip(extra: Record<string, any> = {}) {
  return {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow',
    },
    ...extra,
  };
}

/** 构建员工业绩统计的图表配置 */
export function getChartOptions(activeTabName: any, res: any): any {
  switch (activeTabName) {
    case 'ContractCountPerformance': {
      return {
        grid: getGrid(),
        legend: getLegend(),
        series: [
          {
            name: '当月合同数量（个）',
            type: 'line',
            data: res.map((s: any) => s.currentMonthCount),
          },
          {
            name: '上月合同数量（个）',
            type: 'line',
            data: res.map((s: any) => s.lastMonthCount),
          },
          {
            name: '去年同月合同数量（个）',
            type: 'line',
            data: res.map((s: any) => s.lastYearCount),
          },
          {
            name: '环比增长率（%）',
            type: 'line',
            yAxisIndex: 1,
            data: res.map((s: any) =>
              s.lastMonthCount === 0
                ? 'NULL'
                : (
                    ((s.currentMonthCount - s.lastMonthCount) /
                      s.lastMonthCount) *
                    100
                  ).toFixed(2),
            ),
          },
          {
            name: '同比增长率（%）',
            type: 'line',
            yAxisIndex: 1,
            data: res.map((s: any) =>
              s.lastYearCount === 0
                ? 'NULL'
                : (
                    ((s.currentMonthCount - s.lastYearCount) /
                      s.lastYearCount) *
                    100
                  ).toFixed(2),
            ),
          },
        ],
        toolbox: {
          feature: {
            dataZoom: {
              xAxisIndex: false, // 数据区域缩放：Y 轴不缩放
            },
            brush: {
              type: ['lineX', 'clear'], // 区域缩放按钮、还原按钮
            },
            saveAsImage: { show: true, name: '客户总量分析' }, // 保存为图片
          },
        },
        tooltip: getTooltip(),
        yAxis: [
          {
            type: 'value',
            name: '数量（个）',
            axisTick: {
              show: false,
            },
            axisLabel: {
              color: '#BDBDBD',
              formatter: '{value}',
            },
            /** 坐标轴轴线相关设置 */
            axisLine: {
              lineStyle: {
                color: '#BDBDBD',
              },
            },
            splitLine: {
              show: true,
              lineStyle: {
                color: '#e6e6e6',
              },
            },
          },
          {
            type: 'value',
            name: '',
            axisTick: {
              alignWithLabel: true,
              lineStyle: {
                width: 0,
              },
            },
            axisLabel: {
              color: '#BDBDBD',
              formatter: '{value}%',
            },
            /** 坐标轴轴线相关设置 */
            axisLine: {
              lineStyle: {
                color: '#BDBDBD',
              },
            },
            splitLine: {
              show: true,
              lineStyle: {
                color: '#e6e6e6',
              },
            },
          },
        ],
        xAxis: {
          type: 'category',
          name: '日期',
          data: res.map((s: any) => s.time),
        },
      };
    }
    case 'ContractPricePerformance': {
      return {
        grid: getGrid(),
        legend: getLegend(),
        series: [
          {
            name: '当月合同金额（元）',
            type: 'line',
            data: res.map((s: any) => s.currentMonthCount),
          },
          {
            name: '上月合同金额（元）',
            type: 'line',
            data: res.map((s: any) => s.lastMonthCount),
          },
          {
            name: '去年同月合同金额（元）',
            type: 'line',
            data: res.map((s: any) => s.lastYearCount),
          },
          {
            name: '环比增长率（%）',
            type: 'line',
            yAxisIndex: 1,
            data: res.map((s: any) =>
              s.lastMonthCount === 0
                ? 'NULL'
                : (
                    ((s.currentMonthCount - s.lastMonthCount) /
                      s.lastMonthCount) *
                    100
                  ).toFixed(2),
            ),
          },
          {
            name: '同比增长率（%）',
            type: 'line',
            yAxisIndex: 1,
            data: res.map((s: any) =>
              s.lastYearCount === 0
                ? 'NULL'
                : (
                    ((s.currentMonthCount - s.lastYearCount) /
                      s.lastYearCount) *
                    100
                  ).toFixed(2),
            ),
          },
        ],
        toolbox: {
          feature: {
            dataZoom: {
              xAxisIndex: false, // 数据区域缩放：Y 轴不缩放
            },
            brush: {
              type: ['lineX', 'clear'], // 区域缩放按钮、还原按钮
            },
            saveAsImage: { show: true, name: '客户总量分析' }, // 保存为图片
          },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow',
          },
        },
        yAxis: [
          {
            type: 'value',
            name: '金额（元）',
            axisTick: {
              show: false,
            },
            axisLabel: {
              color: '#BDBDBD',
              formatter: '{value}',
            },
            /** 坐标轴轴线相关设置 */
            axisLine: {
              lineStyle: {
                color: '#BDBDBD',
              },
            },
            splitLine: {
              show: true,
              lineStyle: {
                color: '#e6e6e6',
              },
            },
          },
          {
            type: 'value',
            name: '',
            axisTick: {
              alignWithLabel: true,
              lineStyle: {
                width: 0,
              },
            },
            axisLabel: {
              color: '#BDBDBD',
              formatter: '{value}%',
            },
            /** 坐标轴轴线相关设置 */
            axisLine: {
              lineStyle: {
                color: '#BDBDBD',
              },
            },
            splitLine: {
              show: true,
              lineStyle: {
                color: '#e6e6e6',
              },
            },
          },
        ],
        xAxis: {
          type: 'category',
          name: '日期',
          data: res.map((s: any) => s.time),
        },
      };
    }
    case 'ContractSummary': {
      return {
        grid: getGrid(),
        legend: getLegend(),
        series: [
          {
            name: '合同金额（元）',
            type: 'bar',
            data: res.map((s: any) => s.contractPrice),
          },
          {
            name: '回款金额（元）',
            type: 'bar',
            data: res.map((s: any) => s.receivablePrice),
          },
          {
            name: '未回款金额（元）',
            type: 'line',
            data: res.map((s: any) => s.unreceivedPrice),
          },
        ],
        toolbox: {
          feature: {
            dataZoom: {
              xAxisIndex: false,
            },
            brush: {
              type: ['lineX', 'clear'],
            },
            saveAsImage: { show: true, name: '合同汇总表' },
          },
        },
        tooltip: getTooltip(),
        yAxis: {
          type: 'value',
          name: '金额（元）',
        },
        xAxis: {
          type: 'category',
          name: '月份',
          data: res.map((s: any) => s.time),
        },
      };
    }
    case 'ReceivablePricePerformance': {
      return {
        grid: getGrid(),
        legend: getLegend(),
        series: [
          {
            name: '当月回款金额（元）',
            type: 'line',
            data: res.map((s: any) => s.currentMonthCount),
          },
          {
            name: '上月回款金额（元）',
            type: 'line',
            data: res.map((s: any) => s.lastMonthCount),
          },
          {
            name: '去年同月回款金额（元）',
            type: 'line',
            data: res.map((s: any) => s.lastYearCount),
          },
          {
            name: '环比增长率（%）',
            type: 'line',
            yAxisIndex: 1,
            data: res.map((s: any) =>
              s.lastMonthCount === 0
                ? 'NULL'
                : (
                    ((s.currentMonthCount - s.lastMonthCount) /
                      s.lastMonthCount) *
                    100
                  ).toFixed(2),
            ),
          },
          {
            name: '同比增长率（%）',
            type: 'line',
            yAxisIndex: 1,
            data: res.map((s: any) =>
              s.lastYearCount === 0
                ? 'NULL'
                : (
                    ((s.currentMonthCount - s.lastYearCount) /
                      s.lastYearCount) *
                    100
                  ).toFixed(2),
            ),
          },
        ],
        toolbox: {
          feature: {
            dataZoom: {
              xAxisIndex: false, // 数据区域缩放：Y 轴不缩放
            },
            brush: {
              type: ['lineX', 'clear'], // 区域缩放按钮、还原按钮
            },
            saveAsImage: { show: true, name: '客户总量分析' }, // 保存为图片
          },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow',
          },
        },
        yAxis: [
          {
            type: 'value',
            name: '金额（元）',
            axisTick: {
              show: false,
            },
            axisLabel: {
              color: '#BDBDBD',
              formatter: '{value}',
            },
            /** 坐标轴轴线相关设置 */
            axisLine: {
              lineStyle: {
                color: '#BDBDBD',
              },
            },
            splitLine: {
              show: true,
              lineStyle: {
                color: '#e6e6e6',
              },
            },
          },
          {
            type: 'value',
            name: '',
            axisTick: {
              alignWithLabel: true,
              lineStyle: {
                width: 0,
              },
            },
            axisLabel: {
              color: '#BDBDBD',
              formatter: '{value}%',
            },
            /** 坐标轴轴线相关设置 */
            axisLine: {
              lineStyle: {
                color: '#BDBDBD',
              },
            },
            splitLine: {
              show: true,
              lineStyle: {
                color: '#e6e6e6',
              },
            },
          },
        ],
        xAxis: {
          type: 'category',
          name: '日期',
          data: res.map((s: any) => s.time),
        },
      };
    }
    default: {
      return {};
    }
  }
}

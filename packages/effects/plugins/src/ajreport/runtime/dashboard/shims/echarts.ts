/**
 * 源工程 @/plugins/echarts：按需注册大屏用到的图型和组件，返回 echarts/core。
 * echarts/core 是全局单例，注册是累加的，不影响宿主其他页面已注册的图型；
 * 统计图族（关系图、箱线、K 线、日历等）由各组件在自己的块里另行注册（见 components/core/charts/statChartData.ts）。
 */
import {
  BarChart,
  EffectScatterChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  LinesChart,
  MapChart,
  PictorialBarChart,
  PieChart,
  RadarChart,
  ScatterChart,
} from 'echarts/charts';
import {
  AriaComponent,
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  ParallelComponent,
  PolarComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([
  LegendComponent,
  TitleComponent,
  TooltipComponent,
  ToolboxComponent,
  DataZoomComponent,
  GridComponent,
  PolarComponent,
  AriaComponent,
  ParallelComponent,
  VisualMapComponent,
  BarChart,
  LineChart,
  PieChart,
  MapChart,
  CanvasRenderer,
  PictorialBarChart,
  RadarChart,
  GaugeChart,
  FunnelChart,
  // AJ 大屏用到：散点、涟漪散点、路线（地图组件）、热力图
  ScatterChart,
  EffectScatterChart,
  LinesChart,
  HeatmapChart,
]);

export default echarts;

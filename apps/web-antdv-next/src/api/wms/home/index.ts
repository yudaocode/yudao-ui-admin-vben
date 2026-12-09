import { requestClient } from '#/api/request';

/** WMS 首页库存汇总统计 Response VO */
export interface WmsHomeInventorySummaryRespVO {
  totalQuantity: number; // 总库存数量
  goodsShareList?: {
    id: number; // 商品编号
    name: string; // 商品名称
    quantity: number; // 库存数量
  }[]; // 商品库存占比列表
  warehouseDistributionList?: {
    id: number; // 仓库编号
    name: string; // 仓库名称
    quantity: number; // 库存数量
  }[]; // 仓库库存分布列表
}

/** WMS 首页单据状态统计 Response VO */
export interface WmsHomeOrderStatusRespVO {
  status: number; // 单据状态，参见 WmsOrderStatusEnum 枚举
  count: number; // 单据数量
}

/** WMS 首页单据汇总统计 Response VO */
export interface WmsHomeOrderSummaryRespVO {
  type: number; // 单据类型，参见 WmsOrderTypeEnum 枚举
  total: number; // 单据总数
  statuses?: WmsHomeOrderStatusRespVO[]; // 状态分布
}

/** WMS 首页单据趋势 Response VO */
export interface WmsHomeOrderTrendRespVO {
  time: number | string; // 时间
  receiptCount: number; // 入库单数量
  shipmentCount: number; // 出库单数量
  movementCount: number; // 移库单数量
  checkCount: number; // 盘库单数量
}

/** WMS 首页统计查询参数 */
export interface WmsHomeStatisticsReq {
  warehouseId?: number; // 仓库编号
  goodsLimit?: number; // 商品排行数量
  warehouseLimit?: number; // 仓库排行数量
}

/** 查询首页单据汇总统计 */
export function getOrderSummary(params?: WmsHomeStatisticsReq) {
  return requestClient.get<WmsHomeOrderSummaryRespVO[]>(
    '/wms/home-statistics/order-summary',
    { params },
  );
}

/** 查询首页单据趋势 */
export function getOrderTrend(days?: number, params?: WmsHomeStatisticsReq) {
  return requestClient.get<WmsHomeOrderTrendRespVO[]>(
    '/wms/home-statistics/order-trend',
    { params: { ...params, days } },
  );
}

/** 查询首页库存汇总统计 */
export function getInventorySummary(params?: WmsHomeStatisticsReq) {
  return requestClient.get<WmsHomeInventorySummaryRespVO>(
    '/wms/home-statistics/inventory-summary',
    { params },
  );
}

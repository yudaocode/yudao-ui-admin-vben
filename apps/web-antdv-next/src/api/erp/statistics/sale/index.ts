import { requestClient } from '#/api/request';

/** ERP 销售全局统计 Response VO */
export interface ErpSaleSummaryRespVO {
  todayPrice: number; // 今日销售金额
  yesterdayPrice: number; // 昨日销售金额
  monthPrice: number; // 本月销售金额
  yearPrice: number; // 今年销售金额
}

/** ERP 销售某个时间段的统计 Response VO */
export interface ErpSaleTimeSummaryRespVO {
  time: string; // 时间
  price: number; // 销售金额
}

/** 获得销售统计 */
export function getSaleSummary() {
  return requestClient.get<ErpSaleSummaryRespVO>(
    '/erp/sale-statistics/summary',
  );
}

/** 获得销售时间段统计 */
export function getSaleTimeSummary() {
  return requestClient.get<ErpSaleTimeSummaryRespVO[]>(
    '/erp/sale-statistics/time-summary',
  );
}

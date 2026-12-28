import type { PageParam, PageResult } from '@vben/request';

import type { DataComparisonRespVO } from '#/api/mall/statistics/common';

import { requestClient } from '#/api/request';

/** 商品统计分析 Request VO */
export interface ProductStatisticsReqVO {
  times?: string[]; // 统计时间范围
}

/** 商品统计 Response VO */
export interface ProductStatisticsRespVO {
  id: number; // 编号，主键自增
  time: string; // 统计日期
  spuId: number; // 商品SPU编号
  name: string; // 商品名称
  picUrl: string; // 商品封面图
  browseCount: number; // 浏览量
  browseUserCount: number; // 访客量
  favoriteCount: number; // 收藏数量
  cartCount: number; // 加购数量
  orderCount: number; // 下单件数
  orderPayCount: number; // 支付件数
  orderPayPrice: number; // 支付金额，单位：分
  afterSaleCount: number; // 退款件数
  afterSaleRefundPrice: number; // 退款金额，单位：分
  browseConvertPercent: number; // 访客支付转化率（百分比）
}

/** 查询商品统计分析 */
export function getProductStatisticsAnalyse(params: ProductStatisticsReqVO) {
  return requestClient.get<DataComparisonRespVO<ProductStatisticsRespVO>>(
    '/statistics/product/analyse',
    { params },
  );
}

/** 查询商品统计明细列表（日期维度） */
export function getProductStatisticsList(params: ProductStatisticsReqVO) {
  return requestClient.get<ProductStatisticsRespVO[]>(
    '/statistics/product/list',
    { params },
  );
}

/** 导出商品统计明细 Excel（日期维度） */
export function exportProductStatistics(params: ProductStatisticsReqVO) {
  return requestClient.download('/statistics/product/export-excel', { params });
}

/** 查询商品统计排行榜分页（商品维度） */
export function getProductStatisticsRankPage(
  params: PageParam & ProductStatisticsReqVO,
) {
  return requestClient.get<PageResult<ProductStatisticsRespVO>>(
    '/statistics/product/rank-page',
    { params },
  );
}

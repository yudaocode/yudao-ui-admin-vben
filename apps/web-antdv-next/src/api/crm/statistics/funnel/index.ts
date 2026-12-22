import type { PageParam, PageResult } from '@vben/request';

import type { CrmBusinessRespVO } from '#/api/crm/business';

import { requestClient } from '#/api/request';

/** 销售漏斗 Request VO */
export interface CrmStatisticsFunnelReqVO extends PageParam {
  deptId?: number; // 部门 id
  userId?: number; // 负责人用户 id
  statusTypeId?: number; // 商机状态组编号
  userIds?: number[]; // 负责人用户 id 集合
  interval?: number; // 时间间隔类型，参见 DateIntervalEnum 枚举
  times?: string[]; // 时间范围
}

/** 销售漏斗 Response VO */
export interface CrmStatisticFunnelSummaryRespVO {
  customerCount: number; // 客户数
  businessCount: number; // 商机数
  businessWinCount: number; // 赢单数
}

/** 商机结束状态统计 Response VO */
export interface CrmStatisticsBusinessSummaryByEndStatusRespVO {
  endStatus: number; // 结束状态，参见 CrmBusinessEndStatusEnum 枚举
  businessCount: number; // 商机数
  totalPrice: number; // 商机总金额，单位：元
}

/** 商机阶段统计 Response VO */
export interface CrmStatisticsBusinessSummaryByStatusRespVO {
  statusId: number; // 商机阶段编号
  statusName: string; // 商机阶段名称
  statusPercent: number; // 赢单率，百分比
  sort: number; // 排序
  businessCount: number; // 商机数
  totalPrice: number; // 商机总金额，单位：元
}

/** 新增商机分析(按日期) VO */
export interface CrmStatisticsBusinessSummaryByDateRespVO {
  time: string; // 时间轴
  businessCreateCount: number; // 新增商机数量
  totalPrice: number; // 新增商机金额
}

/** 商机转化率分析(按日期) VO */
export interface CrmStatisticsBusinessInversionRateSummaryByDateRespVO {
  time: string; // 时间轴
  businessCount: number; // 商机数量
  businessWinCount: number; // 赢单商机数
}

/** 按页签加载销售漏斗的表格数据 */
export function getDatas(activeTabName: any, params: any) {
  switch (activeTabName) {
    case 'businessInversionRateSummary': {
      return getBusinessPageByDate(params);
    }
    case 'businessSummary': {
      return getBusinessPageByDate(params);
    }
    case 'funnel': {
      return getBusinessSummaryByStatus(params);
    }
    default: {
      return [];
    }
  }
}

/** 按页签加载销售漏斗的图表数据 */
export function getChartDatas(activeTabName: any, params: any) {
  switch (activeTabName) {
    case 'businessInversionRateSummary': {
      return getBusinessInversionRateSummaryByDate(params);
    }
    case 'businessSummary': {
      return getBusinessSummaryByDate(params);
    }
    case 'funnel': {
      return getBusinessSummaryByStatus(params);
    }
    default: {
      return [];
    }
  }
}

/** 查询销售漏斗统计数据 */
export function getFunnelSummary(params: CrmStatisticsFunnelReqVO) {
  return requestClient.get<CrmStatisticFunnelSummaryRespVO>(
    '/crm/statistics-funnel/get-funnel-summary',
    { params },
  );
}

/** 查询商机结束状态统计 */
export function getBusinessSummaryByEndStatus(
  params: CrmStatisticsFunnelReqVO,
) {
  return requestClient.get<CrmStatisticsBusinessSummaryByEndStatusRespVO[]>(
    '/crm/statistics-funnel/get-business-summary-by-end-status',
    { params },
  );
}

/** 查询商机阶段统计 */
export function getBusinessSummaryByStatus(params: CrmStatisticsFunnelReqVO) {
  return requestClient.get<CrmStatisticsBusinessSummaryByStatusRespVO[]>(
    '/crm/statistics-funnel/get-business-summary-by-status',
    { params },
  );
}

/** 查询新增商机分析（按日期） */
export function getBusinessSummaryByDate(params: CrmStatisticsFunnelReqVO) {
  return requestClient.get<CrmStatisticsBusinessSummaryByDateRespVO[]>(
    '/crm/statistics-funnel/get-business-summary-by-date',
    { params },
  );
}

/** 查询商机转化率分析（按日期） */
export function getBusinessInversionRateSummaryByDate(
  params: CrmStatisticsFunnelReqVO,
) {
  return requestClient.get<
    CrmStatisticsBusinessInversionRateSummaryByDateRespVO[]
  >('/crm/statistics-funnel/get-business-inversion-rate-summary-by-date', {
    params,
  });
}

/** 查询商机分页（按日期） */
export function getBusinessPageByDate(params: CrmStatisticsFunnelReqVO) {
  return requestClient.get<PageResult<CrmBusinessRespVO>>(
    '/crm/statistics-funnel/get-business-page-by-date',
    { params },
  );
}

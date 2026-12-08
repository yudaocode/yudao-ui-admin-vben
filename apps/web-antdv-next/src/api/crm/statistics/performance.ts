import { requestClient } from '#/api/request';

/** CRM 员工业绩统计 Request VO */
export interface CrmStatisticsPerformanceReqVO {
  deptId?: number; // 部门 id
  userId?: number; // 负责人用户 id
  userIds?: number[]; // 负责人用户 id 集合
  times?: string[]; // 时间范围
}

/** CRM 员工业绩统计 Response VO */
export interface CrmStatisticsPerformanceRespVO {
  time: string; // 时间轴
  currentMonthCount: number; // 当月统计结果
  lastMonthCount: number; // 上月统计结果
  lastYearCount: number; // 去年同期统计结果
}

/** CRM 员工业绩合同汇总 Response VO */
export interface CrmStatisticsPerformanceSummaryRespVO {
  time: string; // 时间轴
  contractCount: number; // 合同数量
  contractPrice: number; // 合同金额
  receivablePrice: number; // 回款金额
  unreceivedPrice: number; // 未回款金额
}

/** 员工获得合同金额统计 */
export function getContractPricePerformance(
  params: CrmStatisticsPerformanceReqVO,
) {
  return requestClient.get<CrmStatisticsPerformanceRespVO[]>(
    '/crm/statistics-performance/get-contract-price-performance',
    { params },
  );
}

/** 员工获得回款统计 */
export function getReceivablePricePerformance(
  params: CrmStatisticsPerformanceReqVO,
) {
  return requestClient.get<CrmStatisticsPerformanceRespVO[]>(
    '/crm/statistics-performance/get-receivable-price-performance',
    { params },
  );
}

/** 员工获得签约合同数量统计 */
export function getContractCountPerformance(
  params: CrmStatisticsPerformanceReqVO,
) {
  return requestClient.get<CrmStatisticsPerformanceRespVO[]>(
    '/crm/statistics-performance/get-contract-count-performance',
    { params },
  );
}

/** 获得合同汇总表 */
export function getContractSummary(params: CrmStatisticsPerformanceReqVO) {
  return requestClient.get<CrmStatisticsPerformanceSummaryRespVO[]>(
    '/crm/statistics-performance/get-contract-summary',
    { params },
  );
}

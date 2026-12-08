import { requestClient } from '#/api/request';

/** CRM 业绩目标完成情况 Request VO */
export interface CrmStatisticsPerformanceTargetReqVO {
  deptId?: number; // 部门 id
  userId?: number; // 负责人用户 id
  userIds?: number[]; // 负责人用户 id 集合
  year?: number; // 年份
  bizType?: number; // 目标类型，参见 CrmPerformanceConfigBizTypeEnum 枚举
}

/** CRM 业绩目标完成情况 Response VO */
export interface CrmStatisticsPerformanceTargetRespVO {
  month: number; // 月份
  targetPrice: number; // 目标金额
  currentPrice: number; // 完成金额
  completionRate: number; // 完成率
}

/** 获得业绩目标完成情况 */
export function getPerformanceTargetSummary(
  params: CrmStatisticsPerformanceTargetReqVO,
) {
  return requestClient.get<CrmStatisticsPerformanceTargetRespVO[]>(
    '/crm/statistics-performance-target/get-performance-target-summary',
    { params },
  );
}

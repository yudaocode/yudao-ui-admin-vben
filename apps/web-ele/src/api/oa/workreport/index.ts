import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 工作汇报工作项 */
export interface OaWorkReportWorkItem {
  content: string; // 工作内容
  progress: number; // 完成进度
}

/** 工作汇报计划项 */
export interface OaWorkReportPlanItem {
  content: string; // 计划内容
}

/** OA 工作汇报 */
export interface OaWorkReportRespVO {
  id?: number; // 汇报编号
  no?: string; // 汇报单号
  type: number; // 汇报类型
  status?: number; // 汇报状态
  title?: string; // 汇报标题
  periodKey?: string; // 汇报周期标识
  startTime: Date | number; // 周期开始时间
  endTime: Date | number; // 周期结束时间
  summary?: string; // 工作总结
  plan?: string; // 工作计划补充说明
  problem?: string; // 问题与协调事项
  workItems: OaWorkReportWorkItem[]; // 已完成工作项
  planItems: OaWorkReportPlanItem[]; // 工作计划项
  fileUrls: string[]; // 附件地址列表
  remark?: string; // 备注
  userId?: number; // 汇报人用户编号
  userName?: string; // 汇报人昵称
  deptId?: number; // 汇报人部门编号
  deptName?: string; // 汇报人部门名称
  createTime?: Date; // 创建时间
  updateTime?: Date; // 更新时间
}

/** OA 工作汇报新增/修改 Request VO */
export interface OaWorkReportSaveReqVO {
  id?: number; // 汇报编号
  type: number; // 汇报类型
  title?: string; // 汇报标题
  startTime: Date | number; // 周期开始时间
  endTime: Date | number; // 周期结束时间
  summary?: string; // 工作总结
  plan?: string; // 工作计划补充说明
  problem?: string; // 问题与协调事项
  workItems: OaWorkReportWorkItem[]; // 已完成工作项
  planItems: OaWorkReportPlanItem[]; // 工作计划项
  fileUrls: string[]; // 附件地址列表
  remark?: string; // 备注
}

/** 工作汇报统计的汇报明细 */
export interface OaWorkReportStatisticsReport {
  id: number; // 汇报编号
  no: string; // 汇报单号
  title: string; // 汇报标题
  periodKey: string; // 汇报周期标识
  status: number; // 汇报状态
  startTime: Date; // 开始日期
  createTime: Date; // 创建时间
}

/** 工作汇报员工统计 */
export interface OaWorkReportUserStatistics {
  userId: number; // 员工用户编号
  userName: string; // 员工昵称
  deptId?: number; // 部门编号
  deptName?: string; // 部门名称
  expectedCount: number; // 应填数量
  submittedCount: number; // 已填数量
  missingCount: number; // 未填数量
  submittedReports: OaWorkReportStatisticsReport[]; // 已提交汇报
  missingPeriodKeys: string[]; // 未填周期
}

/** 工作汇报统计 */
export interface OaWorkReportStatisticsRespVO {
  userCount: number; // 统计人数
  expectedCount: number; // 应填数量
  submittedCount: number; // 已填数量
  missingCount: number; // 未填数量
  users: OaWorkReportUserStatistics[]; // 员工统计列表
}

/** 工作汇报统计请求 */
export interface OaWorkReportStatisticsReqVO {
  type: number; // 汇报类型
  startTime: string; // 统计开始时间
  endTime: string; // 统计结束时间
  queryStartTime: string; // 完整周期查询开始时间
  queryEndTime: string; // 完整周期查询结束时间
  deptId?: number; // 部门编号
}

/** OA 我的工作汇报分页 Request VO */
export interface OaWorkReportPageReqVO extends PageParam {
  type?: number; // 汇报类型
  status?: number; // 汇报状态
  no?: string; // 汇报单号
  deptId?: number; // 部门编号
  periodTime?: string[]; // 汇报开始时间范围
  startTime?: string; // 开始日期
  endTime?: string; // 结束日期
  createTime?: string[]; // 创建时间
}

/** 查询我的工作汇报分页 */
export function getWorkReportPage(params: OaWorkReportPageReqVO) {
  return requestClient.get<PageResult<OaWorkReportRespVO>>(
    '/oa/work-report/page',
    { params },
  );
}

/** 查询工作汇报详情 */
export function getWorkReport(id: number) {
  return requestClient.get<OaWorkReportRespVO>('/oa/work-report/get', {
    params: { id },
  });
}

/** 新增工作汇报草稿 */
export function createWorkReport(data: OaWorkReportSaveReqVO) {
  return requestClient.post<number>('/oa/work-report/create', data);
}

/** 修改工作汇报草稿 */
export function updateWorkReport(data: OaWorkReportSaveReqVO) {
  return requestClient.put<boolean>('/oa/work-report/update', data);
}

/** 删除工作汇报草稿 */
export function deleteWorkReport(id: number) {
  return requestClient.delete<boolean>('/oa/work-report/delete', {
    params: { id },
  });
}

/** 提交工作汇报 */
export function submitWorkReport(id: number) {
  return requestClient.put<boolean>('/oa/work-report/submit', null, {
    params: { id },
  });
}

/** 取消提交工作汇报 */
export function cancelWorkReport(id: number) {
  return requestClient.put<boolean>('/oa/work-report/cancel', null, {
    params: { id },
  });
}

/** 查询工作汇报统计 */
export function getWorkReportStatistics(params: OaWorkReportStatisticsReqVO) {
  return requestClient.get<OaWorkReportStatisticsRespVO>(
    '/oa/work-report/statistics',
    { params },
  );
}

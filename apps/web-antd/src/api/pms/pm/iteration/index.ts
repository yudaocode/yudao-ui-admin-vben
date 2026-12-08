import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 项目迭代分页 Request VO */
export interface PmsIterationPageReqVO extends PageParam {
  projectId: number; // 项目编号
  name?: string; // 迭代名称
  status?: number; // 迭代状态
}

/** 项目迭代新增/修改 Request VO */
export interface PmsIterationSaveReqVO {
  id?: number; // 迭代编号
  projectId: number; // 项目编号
  name: string; // 迭代名称
  ownerUserId?: number; // 负责人用户编号
  startTime?: number | string; // 开始时间
  endTime?: number | string; // 结束时间
  target?: string; // 迭代目标
  description?: string; // 迭代描述
}

/** 项目迭代开始 Request VO */
export interface PmsIterationStartReqVO {
  id: number; // 迭代编号
  startTime: number; // 开始时间
  endTime: number; // 结束时间
}

/** 项目迭代 Response VO */
export interface PmsIterationRespVO {
  id: number; // 迭代编号
  projectId: number; // 项目编号
  name: string; // 迭代名称
  ownerUserId?: number; // 负责人用户编号
  status: number; // 迭代状态
  ownerUserName?: string; // 负责人姓名
  startTime?: number | string; // 开始时间
  endTime?: number | string; // 结束时间
  target?: string; // 迭代目标
  description?: string; // 迭代描述
  finishTime?: number; // 完成时间
  sort: number; // 显示顺序
  progress: number; // 完成进度百分比
  createTime: number; // 创建时间
}

/** 迭代概览状态趋势项 Response VO */
export interface PmsIterationOverviewTrendItemRespVO {
  date: string; // 日期
  pendingCount: number; // 当日未开始工作项数量
  processingCount: number; // 当日进行中工作项数量
  completedCount: number; // 当日已完成工作项数量
}

/** 迭代概览燃尽图项 Response VO */
export interface PmsIterationOverviewBurnDownItemRespVO {
  date: string; // 日期
  idealRemaining: number; // 理想剩余工时，单位：小时
  actualRemaining: number; // 实际剩余工时，单位：小时
}

/** 迭代概览动态项 Response VO */
export interface PmsIterationOverviewActivityItemRespVO {
  id: number; // 动态编号
  workItemId: number; // 工作项编号
  workItemSerialNumber: number; // 工作项序号
  workItemName: string; // 工作项名称
  operatorUserId: number; // 操作人编号
  operatorUserName?: string; // 操作人昵称
  content: string; // 动态内容
  createTime: number; // 创建时间
}

/** 迭代概览 Response VO */
export interface PmsIterationOverviewRespVO {
  totalCount: number; // 工作项总数
  pendingCount: number; // 未开始工作项数量
  processingCount: number; // 进行中工作项数量
  completedCount: number; // 已完成工作项数量
  progress: number; // 完成进度百分比
  typeCountMap: Record<number, number>; // 工作项类型数量统计
  typeStatusCountMap: Record<number, Record<number, number>>; // 工作项类型和状态数量统计
  statusTrends: PmsIterationOverviewTrendItemRespVO[]; // 状态趋势
  burnDowns: PmsIterationOverviewBurnDownItemRespVO[]; // 燃尽图数据
  recentActivities: PmsIterationOverviewActivityItemRespVO[]; // 最近动态列表
}

/** 查询迭代分页 */
export function getIterationPage(params: PmsIterationPageReqVO) {
  return requestClient.get<PageResult<PmsIterationRespVO>>(
    '/pms/pm/iteration/page',
    { params },
  );
}

/** 查询迭代详情 */
export function getIteration(id: number) {
  return requestClient.get<PmsIterationRespVO>('/pms/pm/iteration/get', {
    params: { id },
  });
}

/** 查询迭代概览 */
export function getIterationOverview(id: number) {
  return requestClient.get<PmsIterationOverviewRespVO>(
    '/pms/pm/iteration/overview',
    { params: { id } },
  );
}

/** 新增迭代 */
export function createIteration(data: PmsIterationSaveReqVO) {
  return requestClient.post<number>('/pms/pm/iteration/create', data);
}

/** 修改迭代 */
export function updateIteration(data: PmsIterationSaveReqVO) {
  return requestClient.put<boolean>('/pms/pm/iteration/update', data);
}

/** 开始迭代 */
export function startIteration(data: PmsIterationStartReqVO) {
  return requestClient.put<boolean>('/pms/pm/iteration/start', data);
}

/** 完成迭代 */
export function completeIteration(id: number) {
  return requestClient.put<boolean>('/pms/pm/iteration/complete', null, {
    params: { id },
  });
}

/** 删除迭代 */
export function deleteIteration(id: number) {
  return requestClient.delete<boolean>('/pms/pm/iteration/delete', {
    params: { id },
  });
}

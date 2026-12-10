import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 排班计划分页 Request VO */
export interface MesCalPlanPageReqVO extends PageParam {
  code?: string; // 计划编码
  name?: string; // 计划名称
  shiftType?: number; // 轮班方式
  status?: number; // 状态
  calendarType?: number; // 班组类型
  startDate?: string[]; // 开始日期
  endDate?: string[]; // 结束日期
}

/** MES 排班计划新增/修改 Request VO */
export interface MesCalPlanSaveReqVO {
  id?: number; // 计划编号
  code: string; // 计划编码
  name: string; // 计划名称
  calendarType: number; // 班组类型
  startDate: number; // 开始日期
  endDate: number; // 结束日期
  shiftType: number; // 轮班方式
  shiftMethod?: number; // 倒班方式
  shiftCount?: number; // 倒班天数
  status?: number; // 状态
  remark?: string; // 备注
}

/** MES 排班计划 Response VO */
export interface MesCalPlanRespVO {
  id: number; // 计划编号
  code: string; // 计划编码
  name: string; // 计划名称
  calendarType?: number; // 班组类型
  startDate: number; // 开始日期
  endDate: number; // 结束日期
  shiftType?: number; // 轮班方式
  shiftMethod?: number; // 倒班方式
  shiftCount?: number; // 倒班天数
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询排班计划分页 */
export function getPlanPage(params: MesCalPlanPageReqVO) {
  return requestClient.get<PageResult<MesCalPlanRespVO>>('/mes/cal/plan/page', {
    params,
  });
}

/** 查询排班计划 */
export function getPlan(id: number) {
  return requestClient.get<MesCalPlanRespVO>(`/mes/cal/plan/get?id=${id}`);
}

/** 新增排班计划 */
export function createPlan(data: MesCalPlanSaveReqVO) {
  return requestClient.post<number>('/mes/cal/plan/create', data);
}

/** 更新排班计划 */
export function updatePlan(data: MesCalPlanSaveReqVO) {
  return requestClient.put<boolean>('/mes/cal/plan/update', data);
}

/** 确认排班计划 */
export function confirmPlan(id: number) {
  return requestClient.put<boolean>(`/mes/cal/plan/confirm?id=${id}`);
}

/** 删除排班计划 */
export function deletePlan(id: number) {
  return requestClient.delete<boolean>(`/mes/cal/plan/delete?id=${id}`);
}

/** 导出排班计划 Excel */
export function exportPlan(params: MesCalPlanPageReqVO) {
  return requestClient.download('/mes/cal/plan/export-excel', { params });
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 点检保养方案分页 Request VO */
export interface MesDvCheckPlanPageReqVO extends PageParam {
  code?: string; // 方案编码
  name?: string; // 方案名称
  type?: number; // 方案类型
  status?: number; // 状态
  createTime?: string[]; // 创建时间
}

/** MES 点检保养方案新增/修改 Request VO */
export interface MesDvCheckPlanSaveReqVO {
  id?: number; // 编号
  code: string; // 方案编码
  name: string; // 方案名称
  type: number; // 方案类型（1=设备点检，2=设备保养）
  startDate?: Date | number; // 开始日期
  endDate?: Date | number; // 结束日期
  cycleType: number; // 周期类型（1=天，2=周，3=月，4=年）
  cycleCount: number; // 周期数量
  status?: number; // 状态
  remark?: string; // 备注
}

/** MES 点检保养方案 Response VO */
export interface MesDvCheckPlanRespVO {
  id: number; // 编号
  code: string; // 方案编码
  name: string; // 方案名称
  type: number; // 方案类型
  startDate?: Date | number; // 开始日期
  endDate?: Date | number; // 结束日期
  cycleType: number; // 周期类型
  cycleCount: number; // 周期数量
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询点检保养方案分页 */
export function getCheckPlanPage(params: MesDvCheckPlanPageReqVO) {
  return requestClient.get<PageResult<MesDvCheckPlanRespVO>>(
    '/mes/dv/check-plan/page',
    { params },
  );
}

/** 查询点检保养方案 */
export function getCheckPlan(id: number) {
  return requestClient.get<MesDvCheckPlanRespVO>(
    `/mes/dv/check-plan/get?id=${id}`,
  );
}

/** 新增点检保养方案 */
export function createCheckPlan(data: MesDvCheckPlanSaveReqVO) {
  return requestClient.post<number>('/mes/dv/check-plan/create', data);
}

/** 更新点检保养方案 */
export function updateCheckPlan(data: MesDvCheckPlanSaveReqVO) {
  return requestClient.put<boolean>('/mes/dv/check-plan/update', data);
}

/** 启用点检保养方案 */
export function enableCheckPlan(id: number) {
  return requestClient.put<boolean>(`/mes/dv/check-plan/enable?id=${id}`);
}

/** 停用点检保养方案 */
export function disableCheckPlan(id: number) {
  return requestClient.put<boolean>(`/mes/dv/check-plan/disable?id=${id}`);
}

/** 删除点检保养方案 */
export function deleteCheckPlan(id: number) {
  return requestClient.delete<boolean>(`/mes/dv/check-plan/delete?id=${id}`);
}

/** 导出点检保养方案 Excel */
export function exportCheckPlan(params: MesDvCheckPlanPageReqVO) {
  return requestClient.download('/mes/dv/check-plan/export-excel', { params });
}

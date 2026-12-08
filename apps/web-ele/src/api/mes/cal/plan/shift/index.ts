import { requestClient } from '#/api/request';

/** MES 计划班次新增/修改 Request VO */
export interface MesCalPlanShiftSaveReqVO {
  id?: number; // 班次编号
  planId: number; // 排班计划编号
  sort: number; // 显示顺序
  name: string; // 班次名称
  startTime: string; // 开始时间
  endTime: string; // 结束时间
  remark?: string; // 备注
}

/** MES 计划班次 Response VO */
export interface MesCalPlanShiftRespVO {
  id: number; // 班次编号
  planId: number; // 排班计划编号
  sort: number; // 显示顺序
  name: string; // 班次名称
  startTime: string; // 开始时间
  endTime: string; // 结束时间
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询指定排班计划的班次列表 */
export function getPlanShiftListByPlan(planId: number) {
  return requestClient.get<MesCalPlanShiftRespVO[]>(
    `/mes/cal/plan-shift/list-by-plan?planId=${planId}`,
  );
}

/** 新增计划班次 */
export function createPlanShift(data: MesCalPlanShiftSaveReqVO) {
  return requestClient.post<number>('/mes/cal/plan-shift/create', data);
}

/** 修改计划班次 */
export function updatePlanShift(data: MesCalPlanShiftSaveReqVO) {
  return requestClient.put<boolean>('/mes/cal/plan-shift/update', data);
}

/** 删除计划班次 */
export function deletePlanShift(id: number) {
  return requestClient.delete<boolean>(`/mes/cal/plan-shift/delete?id=${id}`);
}

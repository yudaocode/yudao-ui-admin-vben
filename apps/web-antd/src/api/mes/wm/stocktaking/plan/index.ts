import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 盘点方案分页 Request VO */
export interface MesWmStockTakingPlanPageReqVO extends PageParam {
  code?: string; // 方案编码
  name?: string; // 方案名称
  type?: number; // 盘点类型
  status?: number; // 状态
}

/** MES 盘点方案新增/修改 Request VO */
export interface MesWmStockTakingPlanSaveReqVO {
  id?: number; // 编号
  code: string; // 方案编码
  name: string; // 方案名称
  type: number; // 盘点类型
  startTime?: number; // 计划开始时间
  endTime?: number; // 计划结束时间
  blindFlag: boolean; // 是否盲盘
  frozen: boolean; // 是否冻结库存
  remark?: string; // 备注
}

/** MES 盘点方案 Response VO */
export interface MesWmStockTakingPlanRespVO {
  id: number; // 编号
  code: string; // 方案编码
  name: string; // 方案名称
  type: number; // 盘点类型
  startTime?: number; // 计划开始时间
  endTime?: number; // 计划结束时间
  blindFlag: boolean; // 是否盲盘
  frozen: boolean; // 是否冻结库存
  status: number; // 状态
  remark?: string; // 备注
  createTime: string; // 创建时间
}

/** 查询盘点方案分页 */
export function getStockTakingPlanPage(params: MesWmStockTakingPlanPageReqVO) {
  return requestClient.get<PageResult<MesWmStockTakingPlanRespVO>>(
    '/mes/wm/stocktaking-plan/page',
    { params },
  );
}

/** 查询盘点方案 */
export function getStockTakingPlan(id: number) {
  return requestClient.get<MesWmStockTakingPlanRespVO>(
    `/mes/wm/stocktaking-plan/get?id=${id}`,
  );
}

/** 新增盘点方案 */
export function createStockTakingPlan(data: MesWmStockTakingPlanSaveReqVO) {
  return requestClient.post<number>('/mes/wm/stocktaking-plan/create', data);
}

/** 更新盘点方案 */
export function updateStockTakingPlan(data: MesWmStockTakingPlanSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/stocktaking-plan/update', data);
}

/** 更新盘点方案状态 */
export function updateStockTakingPlanStatus(id: number, status: number) {
  return requestClient.put<boolean>(
    '/mes/wm/stocktaking-plan/update-status',
    null,
    {
      params: { id, status },
    },
  );
}

/** 删除盘点方案 */
export function deleteStockTakingPlan(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/stocktaking-plan/delete?id=${id}`,
  );
}

/** 导出盘点方案 Excel */
export function exportStockTakingPlan(params: MesWmStockTakingPlanPageReqVO) {
  return requestClient.download('/mes/wm/stocktaking-plan/export-excel', {
    params,
  });
}

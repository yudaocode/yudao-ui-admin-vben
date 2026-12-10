import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 盘点任务分页 Request VO */
export interface MesWmStockTakingTaskPageReqVO extends PageParam {
  code?: string; // 任务编码
  name?: string; // 任务名称
  type?: number; // 盘点类型
  status?: number; // 状态
  userId?: number; // 盘点人 ID
  planId?: number; // 来源方案 ID
  takingDate?: string[]; // 盘点日期范围
}

/** MES 盘点任务完成 Request VO */
export interface MesWmStockTakingTaskFinishReqVO {
  id: number; // 任务编号
}

/** MES 盘点任务新增/修改 Request VO */
export interface MesWmStockTakingTaskSaveReqVO {
  id?: number; // 编号
  code: string; // 任务编码
  name: string; // 任务名称
  takingDate?: string; // 盘点日期
  type: number; // 盘点类型
  userId: number; // 盘点人 ID
  planId: number; // 来源方案 ID
  startTime?: number; // 开始时间
  endTime?: number; // 结束时间
  blindFlag: boolean; // 是否盲盘
  frozen: boolean; // 是否冻结库存
  remark?: string; // 备注
}

/** MES 盘点任务 Response VO */
export interface MesWmStockTakingTaskRespVO {
  id: number; // 编号
  code: string; // 任务编码
  name: string; // 任务名称
  takingDate?: string; // 盘点日期
  type: number; // 盘点类型
  userId: number; // 盘点人 ID
  userNickname?: string; // 盘点人昵称
  planId?: number; // 来源方案 ID
  planCode?: string; // 来源方案编码
  planName?: string; // 来源方案名称
  blindFlag: boolean; // 是否盲盘
  frozen: boolean; // 是否冻结库存
  startTime?: number; // 开始时间
  endTime?: number; // 结束时间
  status: number; // 状态
  remark?: string; // 备注
  createTime: string; // 创建时间
}

/** 查询盘点任务分页 */
export function getStockTakingPage(params: MesWmStockTakingTaskPageReqVO) {
  return requestClient.get<PageResult<MesWmStockTakingTaskRespVO>>(
    '/mes/wm/stocktaking-task/page',
    { params },
  );
}

/** 查询盘点任务 */
export function getStockTaking(id: number) {
  return requestClient.get<MesWmStockTakingTaskRespVO>(
    `/mes/wm/stocktaking-task/get?id=${id}`,
  );
}

/** 新增盘点任务 */
export function createStockTaking(data: MesWmStockTakingTaskSaveReqVO) {
  return requestClient.post<number>('/mes/wm/stocktaking-task/create', data);
}

/** 更新盘点任务 */
export function updateStockTaking(data: MesWmStockTakingTaskSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/stocktaking-task/update', data);
}

/** 删除盘点任务 */
export function deleteStockTaking(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/stocktaking-task/delete?id=${id}`,
  );
}

/** 提交盘点任务 */
export function submitStockTaking(id: number) {
  return requestClient.put<boolean>('/mes/wm/stocktaking-task/submit', null, {
    params: { id },
  });
}

/** 取消盘点任务 */
export function cancelStockTaking(id: number) {
  return requestClient.put<boolean>('/mes/wm/stocktaking-task/cancel', null, {
    params: { id },
  });
}

/** 完成盘点任务 */
export function finishStockTaking(id: number) {
  return requestClient.put<boolean>('/mes/wm/stocktaking-task/finish', { id });
}

/** 导出盘点任务 Excel */
export function exportStockTaking(params: MesWmStockTakingTaskPageReqVO) {
  return requestClient.download('/mes/wm/stocktaking-task/export-excel', {
    params,
  });
}

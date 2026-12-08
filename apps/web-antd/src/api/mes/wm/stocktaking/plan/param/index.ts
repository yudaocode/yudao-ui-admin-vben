import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 盘点方案参数分页 Request VO */
export interface MesWmStockTakingPlanParamPageReqVO extends PageParam {
  planId?: number; // 方案 ID
}

/** MES 盘点方案参数新增/修改 Request VO */
export interface MesWmStockTakingPlanParamSaveReqVO {
  id?: number; // 编号
  planId: number; // 方案 ID
  type: number; // 参数类型
  valueId: number; // 参数值 ID
  valueCode?: string; // 参数值编码
  valueName?: string; // 参数值名称
  remark?: string; // 备注
}

/** MES 盘点方案参数 Response VO */
export interface MesWmStockTakingPlanParamRespVO {
  id: number; // 编号
  planId: number; // 方案 ID
  type: number; // 参数类型
  valueId: number; // 参数值 ID
  valueCode?: string; // 参数值编码
  valueName?: string; // 参数值名称
  remark?: string; // 备注
}

/** 查询盘点方案条件分页 */
export function getStockTakingPlanParamPage(
  params: MesWmStockTakingPlanParamPageReqVO,
) {
  return requestClient.get<PageResult<MesWmStockTakingPlanParamRespVO>>(
    '/mes/wm/stocktaking-plan-param/page',
    { params },
  );
}

/** 查询盘点方案条件详情 */
export function getStockTakingPlanParam(id: number) {
  return requestClient.get<MesWmStockTakingPlanParamRespVO>(
    `/mes/wm/stocktaking-plan-param/get?id=${id}`,
  );
}

/** 新增盘点方案条件 */
export function createStockTakingPlanParam(
  data: MesWmStockTakingPlanParamSaveReqVO,
) {
  return requestClient.post<number>(
    '/mes/wm/stocktaking-plan-param/create',
    data,
  );
}

/** 修改盘点方案条件 */
export function updateStockTakingPlanParam(
  data: MesWmStockTakingPlanParamSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/mes/wm/stocktaking-plan-param/update',
    data,
  );
}

/** 删除盘点方案条件 */
export function deleteStockTakingPlanParam(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/stocktaking-plan-param/delete?id=${id}`,
  );
}

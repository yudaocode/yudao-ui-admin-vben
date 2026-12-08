import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 仓库分页 Request VO */
export interface MesWmWarehousePageReqVO extends PageParam {
  code?: string; // 仓库编码
  name?: string; // 仓库名称
  frozen?: boolean; // 是否冻结
}

/** MES 仓库新增/修改 Request VO */
export interface MesWmWarehouseSaveReqVO {
  id?: number; // 编号
  code: string; // 仓库编码
  name: string; // 仓库名称
  address?: string; // 仓库地址
  area?: number; // 面积
  chargeUserId?: number; // 负责人用户编号
  frozen: boolean; // 是否冻结
  remark?: string; // 备注
}

/** MES 仓库 Response VO */
export interface MesWmWarehouseRespVO {
  id: number; // 编号
  code: string; // 仓库编码
  name: string; // 仓库名称
  address?: string; // 仓库地址
  area?: number; // 面积
  chargeUserId?: number; // 负责人用户编号
  frozen: boolean; // 是否冻结
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询仓库分页 */
export function getWarehousePage(params: MesWmWarehousePageReqVO) {
  return requestClient.get<PageResult<MesWmWarehouseRespVO>>(
    '/mes/wm/warehouse/page',
    { params },
  );
}

/** 查询仓库精简列表 */
export function getSimpleWarehouseList() {
  return requestClient.get<MesWmWarehouseRespVO[]>(
    '/mes/wm/warehouse/simple-list',
  );
}

/** 查询仓库详情 */
export function getWarehouse(id: number) {
  return requestClient.get<MesWmWarehouseRespVO>(
    `/mes/wm/warehouse/get?id=${id}`,
  );
}

/** 新增仓库 */
export function createWarehouse(data: MesWmWarehouseSaveReqVO) {
  return requestClient.post<number>('/mes/wm/warehouse/create', data);
}

/** 修改仓库 */
export function updateWarehouse(data: MesWmWarehouseSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/warehouse/update', data);
}

/** 删除仓库 */
export function deleteWarehouse(id: number) {
  return requestClient.delete<boolean>(`/mes/wm/warehouse/delete?id=${id}`);
}

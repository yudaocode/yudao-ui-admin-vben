import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** WMS 仓库分页 Request VO */
export interface WmsWarehousePageReqVO extends PageParam {
  code?: string; // 仓库编号
  name?: string; // 仓库名称
}

/** WMS 仓库新增/修改 Request VO */
export interface WmsWarehouseSaveReqVO {
  id?: number; // 编号
  code: string; // 仓库编号
  name: string; // 仓库名称
  sort: number; // 排序
  remark?: string; // 备注
}

/** WMS 仓库 Response VO */
export interface WmsWarehouseRespVO {
  id: number; // 编号
  code?: string; // 仓库编号
  name: string; // 仓库名称
  remark?: string; // 备注
  sort: number; // 排序
  createTime: Date; // 创建时间
}

/** 查询仓库分页 */
export function getWarehousePage(params: WmsWarehousePageReqVO) {
  return requestClient.get<PageResult<WmsWarehouseRespVO>>(
    '/wms/warehouse/page',
    { params },
  );
}

/** 查询仓库精简列表 */
export function getSimpleWarehouseList() {
  return requestClient.get<WmsWarehouseRespVO[]>('/wms/warehouse/simple-list');
}

/** 查询仓库 */
export function getWarehouse(id: number) {
  return requestClient.get<WmsWarehouseRespVO>(`/wms/warehouse/get?id=${id}`);
}

/** 新增仓库 */
export function createWarehouse(data: WmsWarehouseSaveReqVO) {
  return requestClient.post<number>('/wms/warehouse/create', data);
}

/** 更新仓库 */
export function updateWarehouse(data: WmsWarehouseSaveReqVO) {
  return requestClient.put<boolean>('/wms/warehouse/update', data);
}

/** 删除仓库 */
export function deleteWarehouse(id: number) {
  return requestClient.delete<boolean>(`/wms/warehouse/delete?id=${id}`);
}

/** 导出仓库 Excel */
export function exportWarehouse(params: WmsWarehousePageReqVO) {
  return requestClient.download('/wms/warehouse/export-excel', { params });
}

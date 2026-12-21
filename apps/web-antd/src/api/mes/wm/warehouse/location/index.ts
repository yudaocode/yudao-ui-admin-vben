import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 库区分页 Request VO */
export interface MesWmWarehouseLocationPageReqVO extends PageParam {
  code?: string; // 库区编码
  name?: string; // 库区名称
  warehouseId?: number; // 仓库编号
}

/** MES 库区新增/修改 Request VO */
export interface MesWmWarehouseLocationSaveReqVO {
  id?: number; // 编号
  code: string; // 库区编码
  name: string; // 库区名称
  warehouseId: number; // 仓库编号
  area?: number; // 面积
  frozen: boolean; // 是否冻结
  remark?: string; // 备注
}

/** MES 库区 Response VO */
export interface MesWmWarehouseLocationRespVO {
  id: number; // 编号
  code: string; // 库区编码
  name: string; // 库区名称
  warehouseId: number; // 仓库编号
  warehouseName?: string; // 仓库名称
  area?: number; // 面积
  frozen: boolean; // 是否冻结
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询库区分页 */
export function getWarehouseLocationPage(
  params: MesWmWarehouseLocationPageReqVO,
) {
  return requestClient.get<PageResult<MesWmWarehouseLocationRespVO>>(
    '/mes/wm/warehouse-location/page',
    { params },
  );
}

/** 查询库区精简列表 */
export function getSimpleWarehouseLocationList(warehouseId?: number) {
  return requestClient.get<MesWmWarehouseLocationRespVO[]>(
    '/mes/wm/warehouse-location/simple-list',
    { params: { warehouseId } },
  );
}

/** 查询库区 */
export function getWarehouseLocation(id: number) {
  return requestClient.get<MesWmWarehouseLocationRespVO | null>(
    `/mes/wm/warehouse-location/get?id=${id}`,
  );
}

/** 新增库区 */
export function createWarehouseLocation(data: MesWmWarehouseLocationSaveReqVO) {
  return requestClient.post<number>('/mes/wm/warehouse-location/create', data);
}

/** 更新库区 */
export function updateWarehouseLocation(data: MesWmWarehouseLocationSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/warehouse-location/update', data);
}

/** 删除库区 */
export function deleteWarehouseLocation(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/warehouse-location/delete?id=${id}`,
  );
}

/** 批量设置库区下所有库位的混放规则 */
export function updateAreaByLocationId(
  locationId: number,
  allowItemMixing?: boolean,
  allowBatchMixing?: boolean,
) {
  return requestClient.put<boolean>(
    '/mes/wm/warehouse-location/update-by-location-id',
    null,
    { params: { allowBatchMixing, allowItemMixing, locationId } },
  );
}

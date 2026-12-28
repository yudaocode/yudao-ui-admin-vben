import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 仓库分页 Request VO */
export interface ErpWarehousePageReqVO extends PageParam {
  name?: string; // 仓库名称
  status?: number; // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 仓库 Response VO */
export interface ErpWarehouseRespVO {
  id: number; // 仓库编号
  name: string; // 仓库名称
  address?: string; // 仓库地址
  sort: number; // 排序
  remark?: string; // 备注
  principal?: string; // 负责人
  warehousePrice?: number; // 仓储费，单位：元
  truckagePrice?: number; // 搬运费，单位：元
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  defaultStatus?: boolean; // 是否默认
  createTime: Date; // 创建时间
}

/** ERP 仓库新增/修改 Request VO */
export interface ErpWarehouseSaveReqVO {
  id?: number; // 仓库编号
  name: string; // 仓库名称
  address?: string; // 仓库地址
  sort: number; // 排序
  remark?: string; // 备注
  principal?: string; // 负责人
  warehousePrice?: number; // 仓储费，单位：元
  truckagePrice?: number; // 搬运费，单位：元
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[]; // 创建成功的名称数组
  updateNames: string[]; // 更新成功的名称数组
  failureNames: Record<string, string>; // 导入失败集合，key 为名称，value 为失败原因
}

/** 查询仓库分页 */
export function getWarehousePage(params: ErpWarehousePageReqVO) {
  return requestClient.get<PageResult<ErpWarehouseRespVO>>(
    '/erp/warehouse/page',
    { params },
  );
}

/** 查询仓库精简列表 */
export function getSimpleWarehouseList(status?: number) {
  return requestClient.get<ErpWarehouseRespVO[]>('/erp/warehouse/simple-list', {
    params: { status },
  });
}

/** 查询仓库 */
export function getWarehouse(id: number) {
  return requestClient.get<ErpWarehouseRespVO>(`/erp/warehouse/get?id=${id}`);
}

/** 新增仓库 */
export function createWarehouse(data: ErpWarehouseSaveReqVO) {
  return requestClient.post<number>('/erp/warehouse/create', data);
}

/** 更新仓库 */
export function updateWarehouse(data: ErpWarehouseSaveReqVO) {
  return requestClient.put<boolean>('/erp/warehouse/update', data);
}

/** 更新仓库默认状态 */
export function updateWarehouseDefaultStatus(
  id: number,
  defaultStatus: boolean,
) {
  return requestClient.put<boolean>(
    '/erp/warehouse/update-default-status',
    null,
    {
      params: { id, defaultStatus },
    },
  );
}

/** 删除仓库 */
export function deleteWarehouse(id: number) {
  return requestClient.delete<boolean>(`/erp/warehouse/delete?id=${id}`);
}

/** 导出仓库 Excel */
export function exportWarehouse(params: ErpWarehousePageReqVO) {
  return requestClient.download('/erp/warehouse/export-excel', { params });
}

/** 下载仓库导入模板 */
export function importWarehouseTemplate() {
  return requestClient.download('/erp/warehouse/get-import-template');
}

/** 导入仓库 */
export function importWarehouse(file: File, updateSupport: boolean) {
  return requestClient.upload<ErpImportRespVO>('/erp/warehouse/import', {
    file,
    updateSupport,
  });
}

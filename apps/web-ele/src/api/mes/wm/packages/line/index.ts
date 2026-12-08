import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 装箱明细分页 Request VO */
export interface MesWmPackageLinePageReqVO extends PageParam {
  packageId?: number; // 装箱单 ID
}

/** MES 装箱明细新增/修改 Request VO */
export interface MesWmPackageLineSaveReqVO {
  id?: number; // 编号
  packageId: number; // 装箱单 ID
  materialStockId?: number; // 库存记录 ID
  itemId: number; // 产品物料 ID
  quantity: number; // 装箱数量
  workOrderId: number; // 生产工单 ID
  expireDate?: number; // 有效期
  remark?: string; // 备注
}

/** MES 装箱明细 Response VO */
export interface MesWmPackageLineRespVO {
  id: number; // 编号
  packageId: number; // 装箱单 ID
  materialStockId?: number; // 库存记录 ID
  itemId: number; // 产品物料 ID
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  quantity: number; // 装箱数量
  workOrderId?: number; // 生产工单 ID
  workOrderCode?: string; // 生产工单编号
  batchCode?: string; // 批次号
  expireDate?: number; // 有效期
  remark?: string; // 备注
  createTime: string; // 创建时间
}

/** 查询装箱明细分页 */
export function getPackageLinePage(params: MesWmPackageLinePageReqVO) {
  return requestClient.get<PageResult<MesWmPackageLineRespVO>>(
    '/mes/wm/package-line/page',
    { params },
  );
}

/** 查询装箱明细详情 */
export function getPackageLine(id: number) {
  return requestClient.get<MesWmPackageLineRespVO>(
    `/mes/wm/package-line/get?id=${id}`,
  );
}

/** 新增装箱明细 */
export function createPackageLine(data: MesWmPackageLineSaveReqVO) {
  return requestClient.post<number>('/mes/wm/package-line/create', data);
}

/** 修改装箱明细 */
export function updatePackageLine(data: MesWmPackageLineSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/package-line/update', data);
}

/** 删除装箱明细 */
export function deletePackageLine(id: number) {
  return requestClient.delete<boolean>(`/mes/wm/package-line/delete?id=${id}`);
}

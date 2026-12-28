import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 供应商退货单行分页 Request VO */
export interface MesWmReturnVendorLinePageReqVO extends PageParam {
  returnId?: number; // 退货单编号
}

/** MES 供应商退货单行 Save Request VO */
export interface MesWmReturnVendorLineSaveReqVO {
  id?: number; // 行ID
  returnId: number; // 退货单ID
  itemId: number; // 物料ID
  quantity: number; // 退货数量
  batchId?: number; // 批次ID
  batchCode?: string; // 批次号
  remark?: string; // 备注
}

/** MES 供应商退货单行 Response VO */
export interface MesWmReturnVendorLineRespVO {
  id: number; // 行ID
  returnId?: number; // 退货单ID
  itemId?: number; // 物料ID
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  quantity?: number; // 退货数量
  batchId?: number; // 批次ID
  batchCode?: string; // 批次号
  remark?: string; // 备注
  createTime?: Date; // 创建时间
}

/** 查询供应商退货单行分页 */
export function getReturnVendorLinePage(
  params: MesWmReturnVendorLinePageReqVO,
) {
  return requestClient.get<PageResult<MesWmReturnVendorLineRespVO>>(
    '/mes/wm/return-vendor-line/page',
    { params },
  );
}

/** 查询供应商退货单行 */
export function getReturnVendorLine(id: number) {
  return requestClient.get<MesWmReturnVendorLineRespVO | null>(
    `/mes/wm/return-vendor-line/get?id=${id}`,
  );
}

/** 新增供应商退货单行 */
export function createReturnVendorLine(data: MesWmReturnVendorLineSaveReqVO) {
  return requestClient.post<number>('/mes/wm/return-vendor-line/create', data);
}

/** 更新供应商退货单行 */
export function updateReturnVendorLine(data: MesWmReturnVendorLineSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/return-vendor-line/update', data);
}

/** 删除供应商退货单行 */
export function deleteReturnVendorLine(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/return-vendor-line/delete?id=${id}`,
  );
}

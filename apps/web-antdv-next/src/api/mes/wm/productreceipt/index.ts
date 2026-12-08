import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 产品收货单分页 Request VO */
export interface MesWmProductReceiptPageReqVO extends PageParam {
  code?: string; // 收货单编码
  name?: string; // 收货单名称
  workOrderId?: number; // 生产工单编号
  itemId?: number; // 产品物料编号
}

/** MES 产品收货单新增/修改 Request VO */
export interface MesWmProductReceiptSaveReqVO {
  id?: number; // 编号
  code: string; // 收货单编码
  name: string; // 收货单名称
  workOrderId?: number; // 生产工单编号
  receiptDate: number; // 收货日期
  remark?: string; // 备注
}

/** MES 产品收货单 Response VO */
export interface MesWmProductReceiptRespVO {
  id: number; // 编号
  code: string; // 收货单编码
  name?: string; // 收货单名称
  workOrderId?: number; // 生产工单编号
  workOrderCode?: string; // 生产工单编码
  itemId?: number; // 产品物料编号
  itemCode?: string; // 产品物料编码
  itemName?: string; // 产品物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  receiptDate?: number; // 收货日期
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询产品入库单分页 */
export function getProductReceiptPage(params: MesWmProductReceiptPageReqVO) {
  return requestClient.get<PageResult<MesWmProductReceiptRespVO>>(
    '/mes/wm/product-receipt/page',
    { params },
  );
}

/** 查询产品入库单详情 */
export function getProductReceipt(id: number) {
  return requestClient.get<MesWmProductReceiptRespVO>(
    `/mes/wm/product-receipt/get?id=${id}`,
  );
}

/** 新增产品入库单 */
export function createProductReceipt(data: MesWmProductReceiptSaveReqVO) {
  return requestClient.post<number>('/mes/wm/product-receipt/create', data);
}

/** 修改产品入库单 */
export function updateProductReceipt(data: MesWmProductReceiptSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/product-receipt/update', data);
}

/** 删除产品入库单 */
export function deleteProductReceipt(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/product-receipt/delete?id=${id}`,
  );
}

/** 提交产品入库单 */
export function submitProductReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/product-receipt/submit?id=${id}`);
}

/** 执行上架 */
export function stockProductReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/product-receipt/stock?id=${id}`);
}

/** 执行入库 */
export function finishProductReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/product-receipt/finish?id=${id}`);
}

/** 取消产品入库单 */
export function cancelProductReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/product-receipt/cancel?id=${id}`);
}

/** 校验产品入库单明细数量是否与行收货数量一致 */
export function checkProductReceiptQuantity(id: number) {
  return requestClient.get<boolean>(
    `/mes/wm/product-receipt/check-quantity?id=${id}`,
  );
}

/** 导出产品入库单 */
export function exportProductReceipt(params: MesWmProductReceiptPageReqVO) {
  return requestClient.download('/mes/wm/product-receipt/export-excel', {
    params,
  });
}

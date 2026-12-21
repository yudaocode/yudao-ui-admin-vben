import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 采购入库单分页 Request VO */
export interface MesWmItemReceiptPageReqVO extends PageParam {
  code?: string; // 入库单编码
  name?: string; // 入库单名称
  vendorId?: number; // 供应商编号
  receiptDate?: string[]; // 入库日期
}

/** MES 采购入库单新增/修改 Request VO */
export interface MesWmItemReceiptSaveReqVO {
  id?: number; // 编号
  code: string; // 入库单编码
  name: string; // 入库单名称
  iqcId?: number; // 来料检验单编号
  noticeId?: number; // 到货通知单编号
  vendorId: number; // 供应商编号
  receiptDate: Date; // 入库日期
  purchaseOrderCode?: string; // 采购订单号
  remark?: string; // 备注
}

/** MES 采购入库单 Response VO */
export interface MesWmItemReceiptRespVO {
  id: number; // 编号
  code: string; // 入库单编码
  name?: string; // 入库单名称
  iqcId?: number; // 来料检验单编号
  iqcCode?: string; // 来料检验单编码
  noticeId?: number; // 到货通知单编号
  noticeCode?: string; // 到货通知单编码
  purchaseOrderCode?: string; // 采购订单号
  vendorId?: number; // 供应商编号
  vendorName?: string; // 供应商名称
  receiptDate?: Date; // 入库日期
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询采购入库单分页 */
export function getItemReceiptPage(params: MesWmItemReceiptPageReqVO) {
  return requestClient.get<PageResult<MesWmItemReceiptRespVO>>(
    '/mes/wm/item-receipt/page',
    { params },
  );
}

/** 查询采购入库单 */
export function getItemReceipt(id: number) {
  return requestClient.get<MesWmItemReceiptRespVO | null>(
    `/mes/wm/item-receipt/get?id=${id}`,
  );
}

/** 新增采购入库单 */
export function createItemReceipt(data: MesWmItemReceiptSaveReqVO) {
  return requestClient.post<number>('/mes/wm/item-receipt/create', data);
}

/** 更新采购入库单 */
export function updateItemReceipt(data: MesWmItemReceiptSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/item-receipt/update', data);
}

/** 删除采购入库单 */
export function deleteItemReceipt(id: number) {
  return requestClient.delete<boolean>(`/mes/wm/item-receipt/delete?id=${id}`);
}

/** 提交采购入库单 */
export function submitItemReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/item-receipt/submit?id=${id}`);
}

/** 执行上架 */
export function stockItemReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/item-receipt/stock?id=${id}`);
}

/** 执行入库 */
export function finishItemReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/item-receipt/finish?id=${id}`);
}

/** 取消采购入库单 */
export function cancelItemReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/item-receipt/cancel?id=${id}`);
}

/** 导出采购入库单 Excel */
export function exportItemReceipt(params: MesWmItemReceiptPageReqVO) {
  return requestClient.download('/mes/wm/item-receipt/export-excel', {
    params,
  });
}

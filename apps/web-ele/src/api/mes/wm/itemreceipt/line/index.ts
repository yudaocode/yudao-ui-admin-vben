import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 采购入库单行分页 Request VO */
export interface MesWmItemReceiptLinePageReqVO extends PageParam {
  receiptId?: number; // 入库单编号
  vendorId?: number; // 供应商编号
  receiptIds?: number[]; // 入库单编号列表（内部使用，供应商过滤时自动填充）
}

/** MES 采购入库单行新增/修改 Request VO */
export interface MesWmItemReceiptLineSaveReqVO {
  id?: number; // 编号
  receiptId: number; // 入库单编号
  arrivalNoticeLineId?: number; // 到货通知单行编号
  itemId: number; // 物料编号
  receivedQuantity: number; // 入库数量
  productionDate?: number; // 生产日期
  expireDate?: number; // 有效期
  lotNumber?: string; // 生产批号
  remark?: string; // 备注
}

/** MES 采购入库单行 Response VO */
export interface MesWmItemReceiptLineRespVO {
  id: number; // 编号
  receiptId: number; // 入库单编号
  receiptCode?: string; // 入库单编码
  purchaseOrderCode?: string; // 采购订单号
  arrivalNoticeLineId?: number; // 到货通知单行编号
  itemId: number; // 物料编号
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  receivedQuantity?: number; // 入库数量
  batchId?: number; // 批次编号
  batchCode?: string; // 批次编码
  productionDate?: number; // 生产日期
  expireDate?: number; // 有效期
  lotNumber?: string; // 生产批号
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询采购入库单行分页 */
export function getItemReceiptLinePage(params: MesWmItemReceiptLinePageReqVO) {
  return requestClient.get<PageResult<MesWmItemReceiptLineRespVO>>(
    '/mes/wm/item-receipt-line/page',
    { params },
  );
}

/** 查询采购入库单行详情 */
export function getItemReceiptLine(id: number) {
  return requestClient.get<MesWmItemReceiptLineRespVO>(
    `/mes/wm/item-receipt-line/get?id=${id}`,
  );
}

/** 新增采购入库单行 */
export function createItemReceiptLine(data: MesWmItemReceiptLineSaveReqVO) {
  return requestClient.post<number>('/mes/wm/item-receipt-line/create', data);
}

/** 修改采购入库单行 */
export function updateItemReceiptLine(data: MesWmItemReceiptLineSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/item-receipt-line/update', data);
}

/** 删除采购入库单行 */
export function deleteItemReceiptLine(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/item-receipt-line/delete?id=${id}`,
  );
}

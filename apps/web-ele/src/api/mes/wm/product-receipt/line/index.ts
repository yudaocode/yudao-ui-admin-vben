import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 产品收货单行分页 Request VO */
export interface MesWmProductReceiptLinePageReqVO extends PageParam {
  receiptId?: number; // 收货单编号
}

/** MES 产品入库单行新增/修改 Request VO */
export interface MesWmProductReceiptLineSaveReqVO {
  id?: number; // 编号
  receiptId: number; // 收货单编号
  itemId: number; // 物料编号
  materialStockId?: number; // 库存物资记录编号
  quantity: number; // 收货数量
  batchId?: number; // 批次编号
  batchCode?: string; // 批次号
  remark?: string; // 备注
}

/** MES 产品收货单行 Response VO */
export interface MesWmProductReceiptLineRespVO {
  id: number; // 编号
  receiptId: number; // 收货单编号
  itemId: number; // 物料编号
  materialStockId?: number; // 库存物资记录编号
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  quantity?: number; // 收货数量
  batchId?: number; // 批次编号
  batchCode?: string; // 批次号
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询产品收货单行分页 */
export function getProductReceiptLinePage(
  params: MesWmProductReceiptLinePageReqVO,
) {
  return requestClient.get<PageResult<MesWmProductReceiptLineRespVO>>(
    '/mes/wm/product-receipt-line/page',
    { params },
  );
}

/** 查询产品收货单行 */
export function getProductReceiptLine(id: number) {
  return requestClient.get<MesWmProductReceiptLineRespVO | null>(
    `/mes/wm/product-receipt-line/get?id=${id}`,
  );
}

/** 新增产品收货单行 */
export function createProductReceiptLine(
  data: MesWmProductReceiptLineSaveReqVO,
) {
  return requestClient.post<number>(
    '/mes/wm/product-receipt-line/create',
    data,
  );
}

/** 更新产品收货单行 */
export function updateProductReceiptLine(
  data: MesWmProductReceiptLineSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/mes/wm/product-receipt-line/update',
    data,
  );
}

/** 删除产品收货单行 */
export function deleteProductReceiptLine(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/product-receipt-line/delete?id=${id}`,
  );
}

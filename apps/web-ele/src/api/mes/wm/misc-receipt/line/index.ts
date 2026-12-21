import { requestClient } from '#/api/request';

/** MES 杂项入库单行新增/修改 Request VO */
export interface MesWmMiscReceiptLineSaveReqVO {
  id?: number; // 编号
  receiptId: number; // 入库单编号
  itemId: number; // 物料编号
  quantity: number; // 入库数量
  batchCode?: string; // 批次号
  warehouseId: number; // 仓库编号
  locationId: number; // 库区编号
  areaId: number; // 库位编号
  remark?: string; // 备注
}

/** MES 杂项入库单行 Response VO */
export interface MesWmMiscReceiptLineRespVO {
  id: number; // 编号
  receiptId?: number; // 入库单编号
  itemId?: number; // 物料编号
  quantity?: number; // 入库数量
  batchCode?: string; // 批次号
  warehouseId?: number; // 仓库编号
  locationId?: number; // 库区编号
  areaId?: number; // 库位编号
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  warehouseName?: string; // 仓库名称
  locationName?: string; // 库区名称
  areaName?: string; // 库位名称
  remark?: string; // 备注
  createTime?: Date; // 创建时间
}

/** 查询杂项入库单行列表 */
export function getMiscReceiptLineListByReceiptId(receiptId: number) {
  return requestClient.get<MesWmMiscReceiptLineRespVO[]>(
    `/mes/wm/misc-receipt-line/list-by-receipt-id?receiptId=${receiptId}`,
  );
}

/** 查询杂项入库单行 */
export function getMiscReceiptLine(id: number) {
  return requestClient.get<MesWmMiscReceiptLineRespVO | null>(
    `/mes/wm/misc-receipt-line/get?id=${id}`,
  );
}

/** 新增杂项入库单行 */
export function createMiscReceiptLine(data: MesWmMiscReceiptLineSaveReqVO) {
  return requestClient.post<number>('/mes/wm/misc-receipt-line/create', data);
}

/** 更新杂项入库单行 */
export function updateMiscReceiptLine(data: MesWmMiscReceiptLineSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/misc-receipt-line/update', data);
}

/** 删除杂项入库单行 */
export function deleteMiscReceiptLine(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/misc-receipt-line/delete?id=${id}`,
  );
}

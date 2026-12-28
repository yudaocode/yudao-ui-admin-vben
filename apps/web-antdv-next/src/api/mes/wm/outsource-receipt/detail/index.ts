import { requestClient } from '#/api/request';

/** MES 外协入库明细新增/修改 Request VO */
export interface MesWmOutsourceReceiptDetailSaveReqVO {
  id?: number; // 编号
  lineId: number; // 入库单行编号
  receiptId: number; // 入库单编号
  itemId: number; // 物料编号
  quantity: number; // 上架数量
  batchId?: number; // 批次编号
  warehouseId?: number; // 仓库编号
  locationId?: number; // 库区编号
  areaId?: number; // 库位编号
  remark?: string; // 备注
}

/** MES 外协入库明细 Response VO */
export interface MesWmOutsourceReceiptDetailRespVO {
  id: number; // 编号
  lineId: number; // 入库单行编号
  receiptId: number; // 入库单编号
  itemId: number; // 物料编号
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  quantity?: number; // 上架数量
  batchId?: number; // 批次编号
  warehouseId?: number; // 仓库编号
  warehouseName?: string; // 仓库名称
  locationId?: number; // 库区编号
  locationName?: string; // 库区名称
  areaId?: number; // 库位编号
  areaName?: string; // 库位名称
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询外协入库明细列表（按行编号） */
export function getOutsourceReceiptDetailListByLineId(lineId: number) {
  return requestClient.get<MesWmOutsourceReceiptDetailRespVO[]>(
    '/mes/wm/outsource-receipt-detail/list-by-line',
    { params: { lineId } },
  );
}

/** 查询外协入库明细 */
export function getOutsourceReceiptDetail(id: number) {
  return requestClient.get<MesWmOutsourceReceiptDetailRespVO | null>(
    `/mes/wm/outsource-receipt-detail/get?id=${id}`,
  );
}

/** 新增外协入库明细 */
export function createOutsourceReceiptDetail(
  data: MesWmOutsourceReceiptDetailSaveReqVO,
) {
  return requestClient.post<number>(
    '/mes/wm/outsource-receipt-detail/create',
    data,
  );
}

/** 更新外协入库明细 */
export function updateOutsourceReceiptDetail(
  data: MesWmOutsourceReceiptDetailSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/mes/wm/outsource-receipt-detail/update',
    data,
  );
}

/** 删除外协入库明细 */
export function deleteOutsourceReceiptDetail(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/outsource-receipt-detail/delete?id=${id}`,
  );
}

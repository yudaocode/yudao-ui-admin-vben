import { requestClient } from '#/api/request';

/** MES 销售出库明细新增/修改 Request VO */
export interface MesWmProductSalesDetailSaveReqVO {
  id?: number; // 编号
  lineId: number; // 出库单行ID
  salesId: number; // 出库单ID
  itemId: number; // 物料ID
  quantity: number; // 拣货数量
  materialStockId?: number; // 库存记录ID
  batchId?: number; // 批次ID
  batchCode?: string; // 批次号
  warehouseId: number; // 仓库ID
  locationId?: number; // 库区ID
  areaId?: number; // 库位ID
  remark?: string; // 备注
}

/** MES 销售出库明细 Response VO */
export interface MesWmProductSalesDetailRespVO {
  id: number; // 编号
  lineId?: number; // 出库单行ID
  salesId?: number; // 出库单ID
  itemId?: number; // 物料ID
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 单位名称
  quantity?: number; // 拣货数量
  materialStockId?: number; // 库存记录ID
  batchId?: number; // 批次ID
  batchCode?: string; // 批次号
  warehouseId?: number; // 仓库ID
  warehouseName?: string; // 仓库名称
  locationId?: number; // 库区ID
  locationName?: string; // 库区名称
  areaId?: number; // 库位ID
  areaName?: string; // 库位名称
  remark?: string; // 备注
  createTime?: Date; // 创建时间
}

/** 查询销售出库明细列表（按行编号） */
export function getProductSalesDetailListByLineId(lineId: number) {
  return requestClient.get<MesWmProductSalesDetailRespVO[]>(
    '/mes/wm/product-sales-detail/list-by-line',
    { params: { lineId } },
  );
}

/** 查询销售出库明细 */
export function getProductSalesDetail(id: number) {
  return requestClient.get<MesWmProductSalesDetailRespVO | null>(
    `/mes/wm/product-sales-detail/get?id=${id}`,
  );
}

/** 新增销售出库明细 */
export function createProductSalesDetail(
  data: MesWmProductSalesDetailSaveReqVO,
) {
  return requestClient.post<number>(
    '/mes/wm/product-sales-detail/create',
    data,
  );
}

/** 更新销售出库明细 */
export function updateProductSalesDetail(
  data: MesWmProductSalesDetailSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/mes/wm/product-sales-detail/update',
    data,
  );
}

/** 删除销售出库明细 */
export function deleteProductSalesDetail(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/product-sales-detail/delete?id=${id}`,
  );
}

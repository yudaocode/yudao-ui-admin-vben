import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 库存分页 Request VO */
export interface ErpStockPageReqVO extends PageParam {
  productId?: number; // 产品编号
  warehouseId?: number; // 仓库编号
}

/** ERP 库存 Response VO */
export interface ErpStockRespVO {
  id: number; // 编号
  productId: number; // 产品编号
  warehouseId: number; // 仓库编号
  count: number; // 库存数量
  productName: string; // 产品名称
  categoryName: string; // 产品分类
  unitName: string; // 单位
  warehouseName: string; // 仓库名称
}

/** 产品库存查询参数（前端辅助类型，非后端 VO） */
export interface StockQueryReqVO {
  productId: number; // 产品编号
  warehouseId: number; // 仓库编号
}

/** 查询产品库存分页 */
export function getStockPage(params: ErpStockPageReqVO) {
  return requestClient.get<PageResult<ErpStockRespVO>>('/erp/stock/page', {
    params,
  });
}

/** 按产品 + 仓库获得产品库存 */
export function getStockByProductAndWarehouse(
  productId: number,
  warehouseId: number,
) {
  return requestClient.get<ErpStockRespVO | null>('/erp/stock/get', {
    params: { productId, warehouseId },
  });
}

/** 获得产品库存数量 */
export async function getStockCount(productId: number, warehouseId?: number) {
  if (warehouseId !== undefined && warehouseId !== null) {
    const stock = await getStockByProductAndWarehouse(productId, warehouseId);
    return stock?.count ?? 0;
  }
  return requestClient.get<number>('/erp/stock/get-count', {
    params: { productId },
  });
}

/** 导出产品库存 Excel */
export function exportStock(params: ErpStockPageReqVO) {
  return requestClient.download('/erp/stock/export-excel', {
    params,
  });
}

/** 获取指定仓库的库存数量 */
export function getWarehouseStockCount(params: StockQueryReqVO) {
  return getStockCount(params.productId, params.warehouseId);
}

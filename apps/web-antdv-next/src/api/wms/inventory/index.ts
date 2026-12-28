import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** WMS 库存统计分页 Request VO */
export interface WmsInventoryPageReqVO extends PageParam {
  type: string; // 统计维度：warehouse 按仓库，item 按商品
  itemCode?: string; // 商品编码
  itemName?: string; // 商品名称
  skuId?: number; // 商品 SKU 编号
  skuCode?: string; // 规格编号
  skuName?: string; // 规格名称
  warehouseId?: number; // 仓库编号
  minQuantity?: number; // 最小库存数量
  onlyPositiveQuantity?: boolean; // 是否只查询正库存
}

/** WMS 库存统计列表 Request VO */
export interface WmsInventoryListReqVO {
  warehouseId: number; // 仓库编号
}

/** WMS 库存统计 Response VO */
export interface WmsInventoryRespVO {
  id: number; // 编号
  itemId: number; // 商品编号
  itemCode?: string; // 商品编码
  itemName?: string; // 商品名称
  unit?: string; // 商品单位
  skuId: number; // 商品 SKU 编号
  skuCode?: string; // 规格编号
  skuName?: string; // 规格名称
  warehouseId: number; // 仓库编号
  warehouseName?: string; // 仓库名称
  quantity: number; // 库存数量
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询库存统计分页 */
export function getInventoryPage(params: WmsInventoryPageReqVO) {
  return requestClient.get<PageResult<WmsInventoryRespVO>>(
    '/wms/inventory/page',
    { params },
  );
}

/** 查询库存统计列表 */
export function getInventoryList(params: WmsInventoryListReqVO) {
  return requestClient.get<WmsInventoryRespVO[]>('/wms/inventory/list', {
    params,
  });
}

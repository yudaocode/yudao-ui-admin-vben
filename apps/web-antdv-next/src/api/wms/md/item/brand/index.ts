import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** WMS 商品品牌分页 Request VO */
export interface WmsItemBrandPageReqVO extends PageParam {
  code?: string; // 品牌编号
  name?: string; // 品牌名称
}

/** WMS 商品品牌新增/修改 Request VO */
export interface WmsItemBrandSaveReqVO {
  id?: number; // 编号
  code: string; // 品牌编号
  name: string; // 品牌名称
}

/** WMS 商品品牌 Response VO */
export interface WmsItemBrandRespVO {
  id: number; // 编号
  code: string; // 品牌编号
  name: string; // 品牌名称
  createTime: Date; // 创建时间
}

/** 查询商品品牌分页 */
export function getItemBrandPage(params: WmsItemBrandPageReqVO) {
  return requestClient.get<PageResult<WmsItemBrandRespVO>>(
    '/wms/item-brand/page',
    { params },
  );
}

/** 查询商品品牌精简列表 */
export function getSimpleItemBrandList() {
  return requestClient.get<WmsItemBrandRespVO[]>('/wms/item-brand/simple-list');
}

/** 查询商品品牌 */
export function getItemBrand(id: number) {
  return requestClient.get<WmsItemBrandRespVO>(`/wms/item-brand/get?id=${id}`);
}

/** 新增商品品牌 */
export function createItemBrand(data: WmsItemBrandSaveReqVO) {
  return requestClient.post<number>('/wms/item-brand/create', data);
}

/** 更新商品品牌 */
export function updateItemBrand(data: WmsItemBrandSaveReqVO) {
  return requestClient.put<boolean>('/wms/item-brand/update', data);
}

/** 删除商品品牌 */
export function deleteItemBrand(id: number) {
  return requestClient.delete<boolean>(`/wms/item-brand/delete?id=${id}`);
}

/** 导出商品品牌 Excel */
export function exportItemBrand(params: WmsItemBrandPageReqVO) {
  return requestClient.download('/wms/item-brand/export-excel', { params });
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 商品品牌创建 Request VO */
export interface ProductBrandCreateReqVO {
  name: string; // 品牌名称
  picUrl: string; // 品牌图片
  sort: number; // 品牌排序
  description?: string; // 品牌描述
  status: number; // 状态
}

/** 商品品牌更新 Request VO */
export interface ProductBrandUpdateReqVO {
  name: string; // 品牌名称
  picUrl: string; // 品牌图片
  sort: number; // 品牌排序
  description?: string; // 品牌描述
  status: number; // 状态
  id: number; // 品牌编号
}

/** 品牌 Response VO */
export interface ProductBrandRespVO {
  name: string; // 品牌名称
  picUrl: string; // 品牌图片
  sort: number; // 品牌排序
  description?: string; // 品牌描述
  status: number; // 状态
  id: number; // 品牌编号
  createTime: Date; // 创建时间
}

/** 商品品牌分页 Request VO */
export interface ProductBrandPageReqVO extends PageParam {
  name?: string; // 品牌名称
  status?: number; // 状态
  createTime?: string[]; // 创建时间
}

/** 品牌精简信息 Response VO */
export interface ProductBrandSimpleRespVO {
  id: number; // 品牌编号
  name: string; // 品牌名称
}

/** 创建品牌 */
export function createBrand(data: ProductBrandCreateReqVO) {
  return requestClient.post<number>('/product/brand/create', data);
}

/** 更新品牌 */
export function updateBrand(data: ProductBrandUpdateReqVO) {
  return requestClient.put<boolean>('/product/brand/update', data);
}

/** 删除品牌 */
export function deleteBrand(id: number) {
  return requestClient.delete<boolean>(`/product/brand/delete?id=${id}`);
}

/** 获得品牌 */
export function getBrand(id: number) {
  return requestClient.get<ProductBrandRespVO>(`/product/brand/get?id=${id}`);
}

/** 获得品牌分页 */
export function getBrandPage(params: ProductBrandPageReqVO) {
  return requestClient.get<PageResult<ProductBrandRespVO>>(
    '/product/brand/page',
    { params },
  );
}

/** 获取品牌精简信息列表 */
export function getSimpleBrandList() {
  return requestClient.get<ProductBrandSimpleRespVO[]>(
    '/product/brand/list-all-simple',
  );
}

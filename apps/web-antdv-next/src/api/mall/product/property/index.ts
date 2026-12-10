import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 属性项新增/更新 Request VO */
export interface ProductPropertySaveReqVO {
  id?: number; // 主键
  name: string; // 名称
  remark?: string; // 备注
}

/** 属性项 Response VO */
export interface ProductPropertyRespVO {
  id: number; // 编号
  name: string; // 名称
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 属性项 Request VO */
export interface ProductPropertyPageReqVO extends PageParam {
  name?: string; // 名称
  status?: number; // 状态
  createTime?: string[]; // 创建时间
}

/** 商品属性值分页 Request VO */
export interface ProductPropertyValuePageReqVO extends PageParam {
  propertyId?: number; // 属性项的编号
  name?: string; // 名称
  status?: number; // 状态
}

/** 商品属性值 Response VO */
export interface ProductPropertyValueRespVO {
  id?: number; // 主键
  propertyId: number; // 属性项的编号
  name: string; // 名称
  remark?: string; // 备注
  createTime?: Date; // 创建时间
}

/** 商品属性值新增/更新 Request VO */
export interface ProductPropertyValueSaveReqVO {
  id?: number; // 主键
  propertyId: number; // 属性项的编号
  name: string; // 名称
  remark?: string; // 备注
}

/** 新增属性项 */
export function createProperty(data: ProductPropertySaveReqVO) {
  return requestClient.post<number>('/product/property/create', data);
}

/** 更新属性项 */
export function updateProperty(data: ProductPropertySaveReqVO) {
  return requestClient.put<boolean>('/product/property/update', data);
}

/** 删除属性项 */
export function deleteProperty(id: number) {
  return requestClient.delete<boolean>(`/product/property/delete?id=${id}`);
}

/** 查询属性项 */
export function getProperty(id: number) {
  return requestClient.get<ProductPropertyRespVO>(
    `/product/property/get?id=${id}`,
  );
}

/** 查询属性项分页 */
export function getPropertyPage(params: ProductPropertyPageReqVO) {
  return requestClient.get<PageResult<ProductPropertyRespVO>>(
    '/product/property/page',
    { params },
  );
}

/** 查询属性项精简列表 */
export function getSimplePropertyList() {
  return requestClient.get<ProductPropertyRespVO[]>(
    '/product/property/simple-list',
  );
}

/** 查询属性值分页 */
export function getPropertyValuePage(params: ProductPropertyValuePageReqVO) {
  return requestClient.get<PageResult<ProductPropertyValueRespVO>>(
    '/product/property/value/page',
    { params },
  );
}

/** 查询属性值 */
export function getPropertyValue(id: number) {
  return requestClient.get<ProductPropertyValueRespVO>(
    `/product/property/value/get?id=${id}`,
  );
}

/** 新增属性值 */
export function createPropertyValue(data: ProductPropertyValueSaveReqVO) {
  return requestClient.post<number>('/product/property/value/create', data);
}

/** 更新属性值 */
export function updatePropertyValue(data: ProductPropertyValueSaveReqVO) {
  return requestClient.put<boolean>('/product/property/value/update', data);
}

/** 删除属性值 */
export function deletePropertyValue(id: number) {
  return requestClient.delete<boolean>(
    `/product/property/value/delete?id=${id}`,
  );
}

/** 查询属性值精简列表 */
export function getSimplePropertyValueList(propertyId: number) {
  return requestClient.get<ProductPropertyValueRespVO[]>(
    '/product/property/value/simple-list',
    {
      params: { propertyId },
    },
  );
}

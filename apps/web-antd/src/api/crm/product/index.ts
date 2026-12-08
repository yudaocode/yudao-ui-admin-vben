import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** CRM 产品分页 Request VO */
export interface CrmProductPageReqVO extends PageParam {
  name?: string; // 产品名称
  status?: number; // 状态
}

/** CRM 产品创建/修改 Request VO */
export interface CrmProductSaveReqVO {
  id?: number; // 产品编号
  name: string; // 产品名称
  no: string; // 产品编码
  unit?: number; // 单位
  price: number; // 价格
  status: number; // 状态
  categoryId: number; // 产品分类编号
  description?: string; // 产品描述
  ownerUserId: number; // 负责人的用户编号
}

/** CRM 产品 Response VO */
export interface CrmProductRespVO {
  id: number; // 产品编号
  name: string; // 产品名称
  no: string; // 产品编码
  unit?: number; // 单位
  price: number; // 价格，单位：分
  status: number; // 状态
  categoryId: number; // 产品分类编号
  categoryName: string; // 产品分类名字
  description?: string; // 产品描述
  ownerUserId: number; // 负责人的用户编号
  ownerUserName: string; // 负责人的用户昵称
  creator: string; // 创建人编号
  creatorName: string; // 创建人名字
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
}

/** 查询产品列表 */
export function getProductPage(params: CrmProductPageReqVO) {
  return requestClient.get<PageResult<CrmProductRespVO>>('/crm/product/page', {
    params,
  });
}

/** 获得产品精简列表 */
export function getProductSimpleList() {
  return requestClient.get<CrmProductRespVO[]>('/crm/product/simple-list');
}

/** 查询产品详情 */
export function getProduct(id: number) {
  return requestClient.get<CrmProductRespVO>(`/crm/product/get?id=${id}`);
}

/** 新增产品 */
export function createProduct(data: CrmProductSaveReqVO) {
  return requestClient.post<number>('/crm/product/create', data);
}

/** 修改产品 */
export function updateProduct(data: CrmProductSaveReqVO) {
  return requestClient.put<boolean>('/crm/product/update', data);
}

/** 删除产品 */
export function deleteProduct(id: number) {
  return requestClient.delete<boolean>(`/crm/product/delete?id=${id}`);
}

/** 导出产品 */
export function exportProduct(params: CrmProductPageReqVO) {
  return requestClient.download('/crm/product/export-excel', { params });
}

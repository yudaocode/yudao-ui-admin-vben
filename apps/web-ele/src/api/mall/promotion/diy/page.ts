import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 装修页面分页 Request VO */
export interface DiyPagePageReqVO extends PageParam {
  name?: string; // 页面名称
  createTime?: string[]; // 创建时间
}

/** 装修页面 Response VO */
export interface DiyPageRespVO {
  templateId?: number; // 装修模板编号
  name: string; // 页面名称
  remark?: string; // 备注
  previewPicUrls?: string[]; // 预览图
  id: number; // 装修页面编号
  createTime: Date; // 创建时间
}

/** 装修页面创建 Request VO */
export interface DiyPageCreateReqVO {
  templateId?: number; // 装修模板编号
  name: string; // 页面名称
  remark?: string; // 备注
  previewPicUrls?: string[]; // 预览图
}

/** 装修页面更新 Request VO */
export interface DiyPageUpdateReqVO {
  templateId?: number; // 装修模板编号
  name: string; // 页面名称
  remark?: string; // 备注
  previewPicUrls?: string[]; // 预览图
  id: number; // 装修页面编号
}

/** 装修页面属性 Response VO */
export interface DiyPagePropertyRespVO {
  templateId?: number; // 装修模板编号
  name: string; // 页面名称
  remark?: string; // 备注
  previewPicUrls?: string[]; // 预览图
  id: number; // 装修页面编号
  property?: string; // 页面属性
}

/** 装修页面属性更新 Request VO */
export interface DiyPagePropertyUpdateRequestVO {
  id: number; // 装修页面编号
  property: string; // 页面属性，JSON 格式
}

/** 查询装修页面分页 */
export function getDiyPagePage(params: DiyPagePageReqVO) {
  return requestClient.get<PageResult<DiyPageRespVO>>(
    '/promotion/diy-page/page',
    { params },
  );
}

/** 查询装修页面 */
export function getDiyPage(id: number) {
  return requestClient.get<DiyPageRespVO>(`/promotion/diy-page/get?id=${id}`);
}

/** 新增装修页面 */
export function createDiyPage(data: DiyPageCreateReqVO) {
  return requestClient.post<number>('/promotion/diy-page/create', data);
}

/** 更新装修页面 */
export function updateDiyPage(data: DiyPageUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/diy-page/update', data);
}

/** 删除装修页面 */
export function deleteDiyPage(id: number) {
  return requestClient.delete<boolean>(`/promotion/diy-page/delete?id=${id}`);
}

/** 查询装修页面属性 */
export function getDiyPageProperty(id: number) {
  return requestClient.get<DiyPagePropertyRespVO>(
    `/promotion/diy-page/get-property?id=${id}`,
  );
}

/** 更新装修页面属性 */
export function updateDiyPageProperty(data: DiyPagePropertyUpdateRequestVO) {
  return requestClient.put<boolean>(
    '/promotion/diy-page/update-property',
    data,
  );
}

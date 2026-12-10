import type { PageParam, PageResult } from '@vben/request';

import type { DiyPagePropertyRespVO } from '#/api/mall/promotion/diy/page';

import { requestClient } from '#/api/request';

/** 装修模板分页 Request VO */
export interface DiyTemplatePageReqVO extends PageParam {
  name?: string; // 模板名称
  used?: boolean; // 是否使用
  usedTime?: string[]; // 使用时间
  createTime?: string[]; // 创建时间
}

/** 装修模板 Response VO */
export interface DiyTemplateRespVO {
  name: string; // 模板名称
  remark?: string; // 备注
  previewPicUrls?: string[]; // 预览图
  id: number; // 装修模板编号
  createTime: Date; // 创建时间
  used: boolean; // 是否使用
  usedTime?: Date; // 使用时间
}

/** 装修模板创建 Request VO */
export interface DiyTemplateCreateReqVO {
  name: string; // 模板名称
  remark?: string; // 备注
  previewPicUrls?: string[]; // 预览图
}

/** 装修模板更新 Request VO */
export interface DiyTemplateUpdateReqVO {
  name: string; // 模板名称
  remark?: string; // 备注
  previewPicUrls?: string[]; // 预览图
  id: number; // 装修模板编号
}

/** 装修模板属性 Response VO */
export interface DiyTemplatePropertyRespVO {
  name: string; // 模板名称
  remark?: string; // 备注
  previewPicUrls?: string[]; // 预览图
  id: number; // 装修模板编号
  property: string; // 模板属性，JSON 格式
  pages: DiyPagePropertyRespVO[]; // 模板页面
}

/** 装修模板属性更新 Request VO */
export interface DiyTemplatePropertyUpdateRequestVO {
  id: number; // 装修模板编号
  property: string; // 模板属性，JSON 格式
}

/** 查询装修模板分页 */
export function getDiyTemplatePage(params: DiyTemplatePageReqVO) {
  return requestClient.get<PageResult<DiyTemplateRespVO>>(
    '/promotion/diy-template/page',
    { params },
  );
}

/** 查询装修模板 */
export function getDiyTemplate(id: number) {
  return requestClient.get<DiyTemplateRespVO>(
    `/promotion/diy-template/get?id=${id}`,
  );
}

/** 新增装修模板 */
export function createDiyTemplate(data: DiyTemplateCreateReqVO) {
  return requestClient.post<number>('/promotion/diy-template/create', data);
}

/** 更新装修模板 */
export function updateDiyTemplate(data: DiyTemplateUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/diy-template/update', data);
}

/** 删除装修模板 */
export function deleteDiyTemplate(id: number) {
  return requestClient.delete<boolean>(
    `/promotion/diy-template/delete?id=${id}`,
  );
}

/** 使用装修模板 */
export function useDiyTemplate(id: number) {
  return requestClient.put<boolean>(`/promotion/diy-template/use?id=${id}`);
}

/** 查询装修模板属性 */
export function getDiyTemplateProperty(id: number) {
  return requestClient.get<DiyTemplatePropertyRespVO>(
    `/promotion/diy-template/get-property?id=${id}`,
  );
}

/** 更新装修模板属性 */
export function updateDiyTemplateProperty(
  data: DiyTemplatePropertyUpdateRequestVO,
) {
  return requestClient.put<boolean>(
    '/promotion/diy-template/update-property',
    data,
  );
}

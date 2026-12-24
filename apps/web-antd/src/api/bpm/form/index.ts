import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 动态表单分页 Request VO */
export interface BpmFormPageReqVO extends PageParam {
  name?: string; // 表单名称
}

/** 动态表单创建/修改 Request VO */
export interface BpmFormSaveReqVO {
  id?: number; // 表单编号
  name: string; // 表单名称
  conf: string; // 表单的配置，JSON 字符串
  fields: string[]; // 表单项的数组，JSON 字符串的数组
  status: number; // 表单状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
}

/** 动态表单 Response VO */
export interface BpmFormRespVO {
  id: number; // 表单编号
  name: string; // 表单名称
  conf: string; // 表单的配置，JSON 字符串
  fields: string[]; // 表单项的数组，JSON 字符串的数组
  status: number; // 表单状态，参见 CommonStatusEnum 枚举
  remark: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询动态表单分页 */
export function getFormPage(params: BpmFormPageReqVO) {
  return requestClient.get<PageResult<BpmFormRespVO>>('/bpm/form/page', {
    params,
  });
}

/** 查询动态表单 */
export function getForm(id: number) {
  return requestClient.get<BpmFormRespVO>(`/bpm/form/get?id=${id}`);
}

/** 新增动态表单 */
export function createForm(data: BpmFormSaveReqVO) {
  return requestClient.post<number>('/bpm/form/create', data);
}

/** 更新动态表单 */
export function updateForm(data: BpmFormSaveReqVO) {
  return requestClient.put<boolean>('/bpm/form/update', data);
}

/** 删除动态表单 */
export function deleteForm(id: number) {
  return requestClient.delete<boolean>(`/bpm/form/delete?id=${id}`);
}

/** 查询动态表单精简列表（后端只返回 id、name、status） */
export function getSimpleFormList() {
  return requestClient.get<BpmFormRespVO[]>('/bpm/form/simple-list');
}

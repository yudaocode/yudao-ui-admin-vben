import type { Dayjs } from 'dayjs';

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 示例联系人分页 Request VO */
export interface Demo01ContactPageReqVO extends PageParam {
  name?: string; // 名字
  sex?: number; // 性别
  createTime?: string[]; // 创建时间
}

/** 示例联系人新增/修改 Request VO */
export interface Demo01ContactSaveReqVO {
  id?: number; // 编号
  name: string; // 名字
  sex: number; // 性别
  birthday: Dayjs | string; // 出生年
  description: string; // 简介
  avatar?: string; // 头像
}

/** 示例联系人 Response VO */
export interface Demo01ContactRespVO {
  id: number; // 编号
  name: string; // 名字
  sex: number; // 性别
  birthday: Dayjs | string; // 出生年
  description: string; // 简介
  avatar?: string; // 头像
  createTime: Date; // 创建时间
}

/** 查询示例联系人分页 */
export function getDemo01ContactPage(params: Demo01ContactPageReqVO) {
  return requestClient.get<PageResult<Demo01ContactRespVO>>(
    '/infra/demo01-contact/page',
    { params },
  );
}

/** 查询示例联系人 */
export function getDemo01Contact(id: number) {
  return requestClient.get<Demo01ContactRespVO>(
    `/infra/demo01-contact/get?id=${id}`,
  );
}

/** 新增示例联系人 */
export function createDemo01Contact(data: Demo01ContactSaveReqVO) {
  return requestClient.post<number>('/infra/demo01-contact/create', data);
}

/** 更新示例联系人 */
export function updateDemo01Contact(data: Demo01ContactSaveReqVO) {
  return requestClient.put<boolean>('/infra/demo01-contact/update', data);
}

/** 删除示例联系人 */
export function deleteDemo01Contact(id: number) {
  return requestClient.delete<boolean>(`/infra/demo01-contact/delete?id=${id}`);
}

/** 批量删除示例联系人 */
export function deleteDemo01ContactList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/infra/demo01-contact/delete-list?ids=${ids.join(',')}`,
  );
}

/** 导出示例联系人 Excel */
export function exportDemo01Contact(params: Demo01ContactPageReqVO) {
  return requestClient.download('/infra/demo01-contact/export-excel', {
    params,
  });
}

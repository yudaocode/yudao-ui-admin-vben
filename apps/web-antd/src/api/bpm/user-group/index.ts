import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 用户组分页 Request VO */
export interface BpmUserGroupPageReqVO extends PageParam {
  id?: number; // 编号
  name?: string; // 组名
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 用户组创建/修改 Request VO */
export interface BpmUserGroupSaveReqVO {
  id?: number; // 编号
  name: string; // 组名
  description: string; // 描述
  userIds: number[]; // 成员编号数组
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 用户组 Response VO */
export interface BpmUserGroupRespVO {
  id: number; // 编号
  name: string; // 组名
  description: string; // 描述
  userIds: number[]; // 成员编号数组
  status: number; // 状态，参见 CommonStatusEnum 枚举
  createTime: string; // 创建时间
}

/** 查询用户组分页 */
export function getUserGroupPage(params: BpmUserGroupPageReqVO) {
  return requestClient.get<PageResult<BpmUserGroupRespVO>>(
    '/bpm/user-group/page',
    { params },
  );
}

/** 查询用户组详情 */
export function getUserGroup(id: number) {
  return requestClient.get<BpmUserGroupRespVO>(
    `/bpm/user-group/get?id=${id}`,
  );
}

/** 新增用户组 */
export function createUserGroup(data: BpmUserGroupSaveReqVO) {
  return requestClient.post<number>('/bpm/user-group/create', data);
}

/** 修改用户组 */
export function updateUserGroup(data: BpmUserGroupSaveReqVO) {
  return requestClient.put<boolean>('/bpm/user-group/update', data);
}

/** 删除用户组 */
export function deleteUserGroup(id: number) {
  return requestClient.delete<boolean>(`/bpm/user-group/delete?id=${id}`);
}

/** 查询用户组精简列表 */
export function getSimpleUserGroupList() {
  return requestClient.get<BpmUserGroupRespVO[]>(
    '/bpm/user-group/simple-list',
  );
}

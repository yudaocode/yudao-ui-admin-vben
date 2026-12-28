import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 用户分页 Request VO */
export interface UserPageReqVO extends PageParam {
  username?: string; // 用户账号，模糊匹配
  nickname?: string; // 用户昵称，模糊匹配
  mobile?: string; // 手机号码，模糊匹配
  status?: number; // 展示状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
  deptId?: number; // 部门编号，同时筛选子部门
  roleId?: number; // 角色编号
}

/** 用户创建/修改 Request VO */
export interface UserSaveReqVO {
  id?: number; // 用户编号
  username: string; // 用户账号
  nickname: string; // 用户昵称
  remark?: string; // 备注
  deptId?: number; // 部门编号
  postIds?: number[]; // 岗位编号数组
  email?: string; // 用户邮箱
  mobile?: string; // 手机号码
  sex?: number; // 用户性别，参见 SexEnum 枚举
  avatar?: string; // 用户头像
  password?: string; // 密码，仅创建时需要
}

/** 用户信息 Response VO */
export interface UserRespVO {
  id: number; // 用户编号
  username: string; // 用户账号
  nickname: string; // 用户昵称
  remark?: string; // 备注
  deptId?: number; // 部门编号
  deptName?: string; // 部门名称
  postIds?: number[]; // 岗位编号数组
  email?: string; // 用户邮箱
  mobile?: string; // 手机号码
  sex?: number; // 用户性别，参见 SexEnum 枚举
  avatar?: string; // 用户头像
  status: number; // 状态，参见 CommonStatusEnum 枚举
  loginIp: string; // 最后登录 IP
  loginDate: Date; // 最后登录时间
  createTime: Date; // 创建时间
}

/** 用户精简信息 Response VO */
export interface UserSimpleRespVO {
  id: number; // 用户编号
  nickname: string; // 用户昵称
  avatar?: string; // 头像
  sex?: number; // 用户性别，参见 SexEnum 枚举
  deptId?: number; // 部门编号
  deptName?: string; // 部门名称
}

/** 用户更新密码 Request VO */
export interface UserUpdatePasswordReqVO {
  id: number; // 用户编号
  password: string; // 密码
}

/** 用户更新状态 Request VO */
export interface UserUpdateStatusReqVO {
  id: number; // 用户编号
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 用户导入 Response VO */
export interface UserImportRespVO {
  createUsernames: string[]; // 创建成功的用户名数组
  updateUsernames: string[]; // 更新成功的用户名数组
  failureUsernames: Record<string, string>; // 导入失败的用户集合，key 为用户名，value 为失败原因
}

/** 查询用户分页 */
export function getUserPage(params: UserPageReqVO) {
  return requestClient.get<PageResult<UserRespVO>>('/system/user/page', {
    params,
  });
}

/** 查询用户 */
export function getUser(id: number) {
  return requestClient.get<null | UserRespVO>(`/system/user/get?id=${id}`);
}

/** 查询用户列表 */
export function getUserList(ids: number[]) {
  return requestClient.get<UserRespVO[]>('/system/user/list', {
    params: { ids: ids.join(',') },
  });
}

/** 新增用户 */
export function createUser(data: UserSaveReqVO) {
  return requestClient.post<number>('/system/user/create', data);
}

/** 更新用户 */
export function updateUser(data: UserSaveReqVO) {
  return requestClient.put<boolean>('/system/user/update', data);
}

/** 删除用户 */
export function deleteUser(id: number) {
  return requestClient.delete<boolean>(`/system/user/delete?id=${id}`);
}

/** 批量删除用户 */
export function deleteUserList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/user/delete-list?ids=${ids.join(',')}`,
  );
}

/** 导出用户 Excel */
export function exportUser(params: UserPageReqVO) {
  return requestClient.download('/system/user/export-excel', { params });
}

/** 下载用户导入模板 */
export function importUserTemplate() {
  return requestClient.download('/system/user/get-import-template');
}

/** 导入用户 */
export function importUser(file: File, updateSupport: boolean) {
  return requestClient.upload<UserImportRespVO>('/system/user/import', {
    file,
    updateSupport,
  });
}

/** 重置用户密码 */
export function resetUserPassword(id: number, password: string) {
  const data: UserUpdatePasswordReqVO = { id, password };
  return requestClient.put<boolean>('/system/user/update-password', data);
}

/** 更新用户状态 */
export function updateUserStatus(id: number, status: number) {
  const data: UserUpdateStatusReqVO = { id, status };
  return requestClient.put<boolean>('/system/user/update-status', data);
}

/** 查询用户精简列表 */
export function getSimpleUserList() {
  return requestClient.get<UserSimpleRespVO[]>('/system/user/simple-list');
}

/** 查询用户精简信息 */
export function getSimpleUser(id: number | string) {
  return requestClient.get<null | UserSimpleRespVO>('/system/user/get-simple', {
    params: { id },
  });
}

/** 按昵称查询用户精简列表 */
export function getSimpleUserListByNickname(nickname: string) {
  return requestClient.get<UserSimpleRespVO[]>(
    '/system/user/list-by-nickname',
    {
      params: { nickname },
    },
  );
}

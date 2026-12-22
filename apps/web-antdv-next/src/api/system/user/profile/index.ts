import type { DeptSimpleRespVO } from '#/api/system/dept';
import type { PostSimpleRespVO } from '#/api/system/post';

import { requestClient } from '#/api/request';

/** 用户个人中心信息 */
export interface UserProfileRespVO {
  id: number; // 用户编号
  username: string; // 用户账号
  nickname: string; // 用户昵称
  email?: string; // 用户邮箱
  mobile?: string; // 手机号码
  sex?: number; // 用户性别，参见 SexEnum 枚举类
  avatar?: string; // 用户头像
  loginIp: string; // 最后登录 IP
  loginDate: Date; // 最后登录时间
  createTime: Date; // 创建时间
  roles: { id: number; name: string }[]; // 所属角色
  dept?: DeptSimpleRespVO; // 所在部门
  posts: PostSimpleRespVO[]; // 所属岗位数组
}

/** 更新密码请求 */
export interface UserProfileUpdatePasswordReqVO {
  oldPassword: string; // 旧密码
  newPassword: string; // 新密码
}

/** 更新个人信息请求 */
export interface UserProfileUpdateReqVO {
  nickname?: string; // 用户昵称
  email?: string; // 用户邮箱
  mobile?: string; // 手机号码
  sex?: number; // 用户性别，参见 SexEnum 枚举
  avatar?: string; // 用户头像
}

/** 查询登录用户信息 */
export function getUserProfile() {
  return requestClient.get<UserProfileRespVO>('/system/user/profile/get');
}

/** 更新用户个人信息 */
export function updateUserProfile(data: UserProfileUpdateReqVO) {
  return requestClient.put<boolean>('/system/user/profile/update', data);
}

/** 修改用户个人密码 */
export function updateUserPassword(data: UserProfileUpdatePasswordReqVO) {
  return requestClient.put<boolean>(
    '/system/user/profile/update-password',
    data,
  );
}

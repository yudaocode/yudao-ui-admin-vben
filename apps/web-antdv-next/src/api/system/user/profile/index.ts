import { requestClient } from '#/api/request';

/** 用户个人中心信息 */
export interface UserProfileRespVO {
  id: number;
  username: string;
  nickname: string;
  email?: string;
  mobile?: string;
  sex?: number;
  avatar?: string;
  loginIp: string;
  loginDate: Date;
  createTime: Date;
  roles: any[];
  dept: any;
  posts: any[];
}

/** 更新密码请求 */
export interface UserProfileUpdatePasswordReqVO {
  oldPassword: string;
  newPassword: string;
}

/** 更新个人信息请求 */
export interface UserProfileUpdateReqVO {
  nickname?: string;
  email?: string;
  mobile?: string;
  sex?: number;
  avatar?: string;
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

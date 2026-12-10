import { requestClient } from '#/api/request';

/** 群成员 Response VO */
export interface ImGroupMemberRespVO {
  id: number; // 编号
  groupId: number; // 群编号
  userId: number; // 用户编号
  displayUserName?: string; // 组内显示名
  groupRemark?: string; // 群备注
  silent?: boolean; // 是否免打扰
  status?: number; // 成员状态，参见 CommonStatusEnum 枚举
  role?: number; // 成员角色，参见 ImGroupMemberRoleEnum 枚举
  joinTime?: string; // 入群时间
  quitTime?: string; // 退群时间
  muteEndTime?: string; // 禁言到期时间
  createTime?: string; // 创建时间
  nickname?: string; // 用户昵称
  avatar?: string; // 用户头像
}

/** 群成员邀请 Request VO */
export interface ImGroupMemberInviteReqVO {
  groupId: number; // 群编号
  memberUserIds: number[]; // 被邀请的用户编号列表
}

/** 群成员移除 Request VO */
export interface ImGroupMemberRemoveReqVO {
  groupId: number; // 群编号
  memberUserIds: number[]; // 被移除的用户编号列表
}

/** 群成员更新 Request VO */
export interface ImGroupMemberUpdateReqVO {
  groupId: number; // 群编号
  displayUserName?: string; // 群内昵称
  groupRemark?: string; // 群备注
  silent?: boolean; // 是否免打扰
}

/** 邀请用户加入群 */
export function inviteGroupMember(data: ImGroupMemberInviteReqVO) {
  return requestClient.post<boolean>('/im/group/invite', data);
}

/** 退出群 */
export function quitGroup(groupId: number | string) {
  return requestClient.delete<boolean>('/im/group/quit', {
    params: { groupId },
  });
}

/** 移除群成员 */
export function removeGroupMember(data: ImGroupMemberRemoveReqVO) {
  return requestClient.delete<boolean>('/im/group/kicking', { data });
}

/** 查询群成员 */
export function getGroupMember(groupId: number, userId: number) {
  return requestClient.get<ImGroupMemberRespVO>('/im/group-member/get', {
    params: { groupId, userId },
  });
}

/** 查询群成员列表（含已退群成员） */
export function getGroupMemberList(groupId: number | string) {
  return requestClient.get<ImGroupMemberRespVO[]>('/im/group-member/list', {
    params: { groupId },
  });
}

/** 更新群成员 */
export function updateGroupMember(data: ImGroupMemberUpdateReqVO) {
  return requestClient.put<boolean>('/im/group-member/update', data);
}

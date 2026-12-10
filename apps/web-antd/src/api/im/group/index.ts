import type { ImGroupMessageRespVO } from '#/api/im/message/group';

import { requestClient } from '#/api/request';

/** 群 Response VO */
export interface ImGroupRespVO {
  id: number; // 编号
  name: string; // 群名称
  ownerUserId: number; // 群主用户编号
  avatar?: string; // 群头像
  notice?: string; // 群公告
  banned?: boolean; // 是否封禁
  mutedAll?: boolean; // 是否全群禁言
  joinApproval?: boolean; // 进群是否需群主 / 管理员审批
  bannedTime?: string; // 封禁时间
  status: number; // 群状态，参见 CommonStatusEnum 枚举（0 正常 / 1 已解散）
  dissolvedTime?: string; // 解散时间
  createTime?: string; // 创建时间
  joinStatus?: number; // 当前登录用户在该群的成员状态，参见 CommonStatusEnum 枚举（0 在群 / 1 已退群）
  groupRemark?: string; // 当前登录用户对该群的备注
  silent?: boolean; // 当前登录用户是否免打扰
  pinnedMessages?: ImGroupMessageRespVO[]; // 群置顶消息列表，按 pin 顺序（最先置顶的在前）；非该群有效成员时为空
}

/** 群创建 Request VO */
export interface ImGroupCreateReqVO {
  name: string; // 群名称
  memberUserIds?: number[]; // 初始成员用户编号列表（建群同时邀请的好友，不含创建者自己）
  joinApproval?: boolean; // 进群是否需群主 / 管理员审批；不传默认 false 自由进群
}

/** 群更新 Request VO */
export interface ImGroupUpdateReqVO {
  id: number; // 群编号
  name?: string; // 群名称
  avatar?: string; // 群头像
  notice?: string; // 群公告
  joinApproval?: boolean; // 进群是否需群主 / 管理员审批
}

/** 添加群管理员 Request VO */
export interface ImGroupAdminAddReqVO {
  id: number; // 群编号
  userIds: number[]; // 目标用户编号列表
}

/** 撤销群管理员 Request VO */
export interface ImGroupAdminRemoveReqVO {
  id: number; // 群编号
  userIds: number[]; // 目标用户编号列表
}

/** 群主转让 Request VO */
export interface ImGroupTransferOwnerReqVO {
  id: number; // 群编号
  newOwnerUserId: number; // 新群主用户编号
}

/** 群消息置顶 / 取消置顶 Request VO */
export interface ImGroupMessagePinReqVO {
  id: number; // 群编号
  messageId: number; // 消息编号
}

/** 全群禁言 / 取消 Request VO */
export interface ImGroupMuteAllReqVO {
  id: number; // 群编号
  mutedAll: boolean; // 是否全群禁言
}

/** 成员禁言 Request VO */
export interface ImGroupMuteMemberReqVO {
  id: number; // 群编号
  userId: number; // 被禁言的用户编号
  mutedSeconds: number; // 禁言时长（秒），0 表示永久禁言
}

/** 取消成员禁言 Request VO */
export interface ImGroupCancelMuteMemberReqVO {
  id: number; // 群编号
  userId: number; // 被取消禁言的用户编号
}

/** 查询当前登录用户的群列表（含已退出、已解散、已封禁的群） */
export function getMyGroupList() {
  return requestClient.get<ImGroupRespVO[]>('/im/group/list');
}

/** 查询群 */
export function getGroup(id: number | string) {
  return requestClient.get<ImGroupRespVO>('/im/group/get', {
    params: { id },
  });
}

/** 创建群 */
export function createGroup(data: ImGroupCreateReqVO) {
  return requestClient.post<ImGroupRespVO>('/im/group/create', data);
}

/** 更新群 */
export function updateGroup(data: ImGroupUpdateReqVO) {
  return requestClient.put<ImGroupRespVO>('/im/group/update', data);
}

/** 解散群 */
export function dissolveGroup(id: number | string) {
  return requestClient.delete<boolean>('/im/group/dissolve', {
    params: { id },
  });
}

/** 添加群管理员（仅群主） */
export function addGroupAdmin(data: ImGroupAdminAddReqVO) {
  return requestClient.put<boolean>('/im/group/add-admin', data);
}

/** 撤销群管理员（仅群主） */
export function removeGroupAdmin(data: ImGroupAdminRemoveReqVO) {
  return requestClient.put<boolean>('/im/group/remove-admin', data);
}

/** 转让群主（仅群主） */
export function transferGroupOwner(data: ImGroupTransferOwnerReqVO) {
  return requestClient.put<boolean>('/im/group/transfer-owner', data);
}

/** 置顶群消息（仅群主 / 管理员） */
export function pinGroupMessage(data: ImGroupMessagePinReqVO) {
  return requestClient.put<boolean>('/im/group/pin-message', data);
}

/** 取消置顶群消息（仅群主 / 管理员） */
export function unpinGroupMessage(data: ImGroupMessagePinReqVO) {
  return requestClient.put<boolean>('/im/group/unpin-message', data);
}

/** 全群禁言 / 取消（仅群主 / 管理员） */
export function muteAll(data: ImGroupMuteAllReqVO) {
  return requestClient.put<boolean>('/im/group/mute-all', data);
}

/** 禁言成员（仅群主 / 管理员） */
export function muteMember(data: ImGroupMuteMemberReqVO) {
  return requestClient.put<boolean>('/im/group/mute-member', data);
}

/** 取消成员禁言（仅群主 / 管理员） */
export function cancelMuteMember(data: ImGroupCancelMuteMemberReqVO) {
  return requestClient.put<boolean>('/im/group/cancel-mute-member', data);
}

import { requestClient } from '#/api/request';

/** IM 好友申请 Response VO */
export interface ImFriendRequestRespVO {
  id: number; // 申请编号
  fromUserId: number; // 发起方用户编号
  toUserId: number; // 接收方用户编号
  handleResult: number; // 处理结果，参见 ImFriendRequestHandleResultEnum 枚举
  applyContent?: string; // 申请理由
  handleContent?: string; // 处理理由（接收方拒绝时可选填）
  addSource?: number; // 添加来源，参见 ImFriendAddSourceEnum 枚举
  handleTime?: string; // 处理时间
  createTime: string; // 申请创建时间
  updateTime?: number; // 最近更新时间（增量拉取游标用）
  fromNickname?: string; // 发起方昵称（实时聚合自 AdminUser）
  fromAvatar?: string; // 发起方头像（实时聚合自 AdminUser）
  toNickname?: string; // 接收方昵称（实时聚合自 AdminUser）
  toAvatar?: string; // 接收方头像（实时聚合自 AdminUser）
}

/** IM 好友申请发起 Request VO */
export interface ImFriendRequestApplyReqVO {
  toUserId: number; // 接收方用户编号
  applyContent?: string; // 申请理由
  displayName?: string; // 对接收方的备注（仅自己可见）
  addSource?: number; // 添加来源，参见 ImFriendAddSourceEnum 枚举
}

/** 发起好友申请 */
export function applyFriendRequest(data: ImFriendRequestApplyReqVO) {
  return requestClient.post<null | number>('/im/friend-request/apply', data);
}

/** 同意好友申请 */
export function agreeFriendRequest(id: number | string) {
  return requestClient.put<boolean>('/im/friend-request/agree', undefined, {
    params: { id },
  });
}

/** 拒绝好友申请 */
export function refuseFriendRequest(
  id: number | string,
  handleContent?: string,
) {
  return requestClient.put<boolean>('/im/friend-request/refuse', undefined, {
    params: { id, handleContent },
  });
}

/** 查询当前用户的好友申请列表（按 maxId 游标翻页） */
export function getMyFriendRequestList(limit: number, maxId?: number) {
  const params: Record<string, number> = { limit };
  if (maxId !== undefined && maxId !== null) {
    params.maxId = maxId;
  }
  return requestClient.get<ImFriendRequestRespVO[]>('/im/friend-request/list', {
    params,
  });
}

/** 增量拉取当前用户的好友申请（重连 / 离线补偿） */
export function pullMyFriendRequestList(params: {
  lastId?: number;
  lastUpdateTime?: number;
  limit: number;
}) {
  return requestClient.get<ImFriendRequestRespVO[]>('/im/friend-request/pull', {
    params,
  });
}

/** 查询好友申请（仅申请人或接收人可见，否则返回空） */
export function getMyFriendRequest(id: number) {
  return requestClient.get<ImFriendRequestRespVO | null>(
    '/im/friend-request/get',
    { params: { id } },
  );
}

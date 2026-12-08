import { requestClient } from '#/api/request';

/** IM 频道消息拉取 Response VO */
export interface ImChannelMessagePullRespVO {
  id: number; // 编号
  clientMessageId?: string; // 客户端消息编号（后端无此字段，前端消息联合类型按需使用）
  channelId: number; // 频道编号
  materialId: number; // 素材编号
  type: number; // 消息类型
  content: string; // 消息内容；payload JSON 快照
  receiptStatus?: number; // 当前用户回执 / 已读态；按 Redis 读位置计算（已读 DONE，未读 PENDING），参见 ImMessageReceiptStatusEnum 枚举类
  sendTime: string; // 发送时间
}

/** 拉取当前用户应收的频道消息（离线增量）；按 minId 游标分页 */
export function pullChannelMessageList(
  params: { minId: number; size?: number },
  signal?: AbortSignal,
) {
  return requestClient.get<ImChannelMessagePullRespVO[]>(
    '/im/channel/message/pull',
    { params, signal },
  );
}

/** 上报频道消息已读位置；切到频道会话或拉到新消息后调 */
export function readChannelMessages(channelId: number, messageId: number) {
  return requestClient.put<boolean>('/im/channel/message/read', undefined, {
    params: { channelId, messageId },
  });
}

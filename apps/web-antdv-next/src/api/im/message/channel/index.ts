import { requestClient } from '#/api/request';

/** IM 频道消息拉取 Response VO */
export interface ImChannelMessagePullRespVO {
  id: number; // 编号
  clientMessageId?: string; // 客户端消息编号（后端无此字段，前端消息联合类型按需使用）
  channelId: number; // 频道编号
  materialId: number; // 素材编号
  type: number; // 消息类型，参见 ImContentTypeEnum 枚举
  content: string; // 消息内容；payload JSON 快照
  receiptStatus?: number; // 当前用户回执 / 已读态；按会话读位置计算（已读 DONE，未读 PENDING），参见 ImMessageReceiptStatusEnum 枚举
  sendTime: string; // 发送时间
}

/** 增量拉取频道消息 */
export function pullChannelMessageList(
  params: { minId: number; size?: number },
  signal?: AbortSignal,
) {
  return requestClient.get<ImChannelMessagePullRespVO[]>(
    '/im/channel/message/pull',
    { params, signal },
  );
}

/** 标记频道消息已读 */
export function readChannelMessages(channelId: number, messageId: number) {
  return requestClient.put<boolean>('/im/channel/message/read', undefined, {
    params: { channelId, messageId },
  });
}

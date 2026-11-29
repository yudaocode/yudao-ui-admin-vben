import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiSessionApi {
  /** AI 会话信息 */
  export interface Session {
    id: number; // 编号
    agentId: number; // Agent 编号
    agentName?: string; // Agent 名称
    agentAvatar?: string; // Agent 头像
    userId: number; // 用户编号
    userNickname?: string; // 用户昵称
    title: string; // 标题
    pinned?: boolean; // 是否置顶
    pinnedTime?: Date; // 置顶时间
    modelId?: number; // 会话选用的模型编号
    modelName?: string; // 会话选用的模型名称
    messageCount?: number; // 消息数，仅管理端分页返回
    createTime: Date; // 创建时间
    updateTime: Date; // 更新时间
  }
}

/** 创建【我的】会话 */
export function createSessionMy(agentId: number) {
  return requestClient.post<number>('/ai1/session/create-my', { agentId });
}

/** 修改【我的】会话（标题、置顶） */
export function updateSessionMy(data: {
  id: number;
  pinned?: boolean;
  title?: string;
}) {
  return requestClient.put('/ai1/session/update-my', data);
}

/** 切换【我的】会话模型，modelId 为空时恢复 Agent 默认模型 */
export function updateSessionModelMy(data: { id: number; modelId?: number }) {
  return requestClient.put('/ai1/session/update-model-my', data);
}

/** 获得【我的】会话 */
export function getSessionMy(id: number) {
  return requestClient.get<AiSessionApi.Session>(
    `/ai1/session/get-my?id=${id}`,
  );
}

/** 删除【我的】会话 */
export function deleteSessionMy(id: number) {
  return requestClient.delete(`/ai1/session/delete-my?id=${id}`);
}

/** 获得【我的】会话列表 */
export function getSessionMyList(agentId?: number) {
  return requestClient.get<AiSessionApi.Session[]>('/ai1/session/my-list', {
    params: { agentId },
  });
}

/** 获得会话分页（管理端） */
export function getSessionPage(params: PageParam) {
  return requestClient.get<PageResult<AiSessionApi.Session>>(
    '/ai1/session/page',
    { params },
  );
}

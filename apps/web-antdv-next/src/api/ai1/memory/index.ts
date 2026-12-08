import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** AI 长期记忆分页 Request VO */
export interface AiAgentMemoryPageReqVO extends PageParam {
  agentId?: number; // Agent 编号
  userId?: number; // 用户编号
}

/** AI 长期记忆 Response VO */
export interface AiAgentMemoryRespVO {
  id: number; // 编号
  agentId: number; // Agent 编号
  agentName?: string; // Agent 名称
  userId: number; // 用户编号
  userNickname?: string; // 用户昵称
  content: string; // 记忆正文，按维度分节的 Markdown
  lastMessageId: number; // 已归档的最后消息编号
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
}

/** AI 长期记忆【我的】修改 Request VO */
export interface AiAgentMemoryUpdateMyReqVO {
  agentId: number; // Agent 编号
  content: string; // 记忆正文
}

/** AI 长期记忆修改 Request VO */
export interface AiAgentMemoryUpdateReqVO {
  id: number; // 编号
  content: string; // 记忆正文
}

/** 获得【我的】长期记忆，不存在时返回空 */
export function getMemoryMy(agentId: number) {
  return requestClient.get<AiAgentMemoryRespVO | undefined>(
    `/ai1/agent/memory/get-my?agentId=${agentId}`,
  );
}

/** 更新【我的】长期记忆 */
export function updateMemoryMy(data: AiAgentMemoryUpdateMyReqVO) {
  return requestClient.put<boolean>('/ai1/agent/memory/update-my', data);
}

/** 清空【我的】长期记忆：已有对话不会再被归档 */
export function clearMemoryMy(agentId: number) {
  return requestClient.delete<boolean>(
    `/ai1/agent/memory/clear-my?agentId=${agentId}`,
  );
}

/** 获得长期记忆分页 */
export function getMemoryPage(params: AiAgentMemoryPageReqVO) {
  return requestClient.get<PageResult<AiAgentMemoryRespVO>>(
    '/ai1/agent/memory/page',
    { params },
  );
}

/** 获得长期记忆 */
export function getMemory(id: number) {
  return requestClient.get<AiAgentMemoryRespVO>(
    `/ai1/agent/memory/get?id=${id}`,
  );
}

/** 更新长期记忆正文 */
export function updateMemory(data: AiAgentMemoryUpdateReqVO) {
  return requestClient.put<boolean>('/ai1/agent/memory/update', data);
}

/** 删除长期记忆，之后会根据历史对话重新生成 */
export function deleteMemory(id: number) {
  return requestClient.delete<boolean>(`/ai1/agent/memory/delete?id=${id}`);
}

/** 批量删除长期记忆 */
export function deleteMemoryList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/ai1/agent/memory/delete-list?ids=${ids.join(',')}`,
  );
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiMemoryApi {
  /** AI 长期记忆信息 */
  export interface Memory {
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
}

/** 获得【我的】长期记忆，不存在时返回空 */
export function getMemoryMy(agentId: number) {
  return requestClient.get<AiMemoryApi.Memory | undefined>(
    `/ai1/agent/memory/get-my?agentId=${agentId}`,
  );
}

/** 修改【我的】长期记忆 */
export function updateMemoryMy(data: { agentId: number; content: string }) {
  return requestClient.put('/ai1/agent/memory/update-my', data);
}

/** 清空【我的】长期记忆：已有对话不会再被归档 */
export function clearMemoryMy(agentId: number) {
  return requestClient.delete(`/ai1/agent/memory/clear-my?agentId=${agentId}`);
}

/** 查询长期记忆分页 */
export function getMemoryPage(params: PageParam) {
  return requestClient.get<PageResult<AiMemoryApi.Memory>>(
    '/ai1/agent/memory/page',
    { params },
  );
}

/** 查询长期记忆详情 */
export function getMemory(id: number) {
  return requestClient.get<AiMemoryApi.Memory>(
    `/ai1/agent/memory/get?id=${id}`,
  );
}

/** 修改长期记忆正文 */
export function updateMemory(data: Pick<AiMemoryApi.Memory, 'content' | 'id'>) {
  return requestClient.put('/ai1/agent/memory/update', data);
}

/** 删除长期记忆，之后会根据历史对话重新生成 */
export function deleteMemory(id: number) {
  return requestClient.delete(`/ai1/agent/memory/delete?id=${id}`);
}

/** 批量删除长期记忆 */
export function deleteMemoryList(ids: number[]) {
  return requestClient.delete(
    `/ai1/agent/memory/delete-list?ids=${ids.join(',')}`,
  );
}

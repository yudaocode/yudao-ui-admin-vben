import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiKnowledgeKnowledgeApi {
  export interface Knowledge {
    id: number; // 编号
    name: string; // 知识库名称
    description: string; // 知识库描述
    embeddingModelId: number; // 嵌入模型编号，高质量模式时维护
    embeddingModel?: string; // 嵌入模型名称
    topK: number; // topK
    similarityThreshold: number; // 相似度阈值
    status?: number; // 状态
    userId?: number; // 创建者编号，为空表示管理后台创建
    publicStatus?: boolean; // 是否公开到广场
    agentNames?: string[]; // 引用的 Agent 名称
    createTime?: Date; // 创建时间
  }
}

/** 查询知识库分页（控制台） */
export function getKnowledgePage(params: PageParam) {
  return requestClient.get<PageResult<AiKnowledgeKnowledgeApi.Knowledge>>(
    '/ai/knowledge/page',
    { params },
  );
}

/** 查询我的知识库分页 */
export function getKnowledgeMyPage(params: PageParam) {
  return requestClient.get<PageResult<AiKnowledgeKnowledgeApi.Knowledge>>(
    '/ai/knowledge/my-page',
    { params },
  );
}

/** 查询知识库广场分页 */
export function getKnowledgePlazaPage(params: PageParam) {
  return requestClient.get<PageResult<AiKnowledgeKnowledgeApi.Knowledge>>(
    '/ai/knowledge/market-page',
    { params },
  );
}

/** 查询知识库详情：公开的、本人的或有 ai:knowledge:query 权限可看 */
export function getKnowledge(id: number) {
  return requestClient.get<AiKnowledgeKnowledgeApi.Knowledge>(
    `/ai/knowledge/get?id=${id}`,
  );
}

/** 新增知识库（控制台） */
export function createKnowledge(data: AiKnowledgeKnowledgeApi.Knowledge) {
  return requestClient.post('/ai/knowledge/create', data);
}

/** 新增我的知识库 */
export function createKnowledgeMy(data: AiKnowledgeKnowledgeApi.Knowledge) {
  return requestClient.post('/ai/knowledge/create-my', data);
}

/** 修改知识库（控制台） */
export function updateKnowledge(data: AiKnowledgeKnowledgeApi.Knowledge) {
  return requestClient.put('/ai/knowledge/update', data);
}

/** 修改我的知识库 */
export function updateKnowledgeMy(data: AiKnowledgeKnowledgeApi.Knowledge) {
  return requestClient.put('/ai/knowledge/update-my', data);
}

/** 上架/下架知识库到广场（控制台） */
export function updateKnowledgePublicStatus(
  id: number,
  publicStatus: boolean,
) {
  return requestClient.put('/ai/knowledge/update-public-status', null, {
    params: { id, publicStatus },
  });
}

/** 删除知识库（控制台） */
export function deleteKnowledge(id: number) {
  return requestClient.delete(`/ai/knowledge/delete?id=${id}`);
}

/** 删除我的知识库 */
export function deleteKnowledgeMy(id: number) {
  return requestClient.delete(`/ai/knowledge/delete-my?id=${id}`);
}

/** 获取当前用户可用的知识库简单列表 */
export function getKnowledgeSimpleList() {
  return requestClient.get<AiKnowledgeKnowledgeApi.Knowledge[]>(
    '/ai/knowledge/simple-list',
  );
}

/** 获取控制台知识库简单列表（需要 ai:agent:query 权限） */
export function getKnowledgeConsoleSimpleList() {
  return requestClient.get<AiKnowledgeKnowledgeApi.Knowledge[]>(
    '/ai/knowledge/console-simple-list',
  );
}

/** 获取知识库简单列表（兼容旧方法名） */
export function getSimpleKnowledgeList() {
  return requestClient.get<AiKnowledgeKnowledgeApi.Knowledge[]>(
    '/ai/knowledge/simple-list',
  );
}

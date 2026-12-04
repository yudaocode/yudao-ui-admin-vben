import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiModelApi {
  /** AI 模型 */
  export interface Model {
    id: number; // 编号
    providerId: number; // 模型供应商编号
    name: string; // 模型名字
    description?: string; // 模型简介
    iconUrl?: string; // 模型图标地址
    model: string; // 模型标识
    platform: string; // 模型平台
    type: number; // 模型类型
    sort: number; // 排序
    status: number; // 状态
    temperature?: number; // 温度参数
    contextTokens?: number; // 上下文窗口 Token 数，对话模型必填
    maxOutputTokens?: number; // 输出 Token 上限，对话模型必填
    inputModalities?: string[]; // 输入模态数组
    reasoningConfig?: ModelReasoningConfig; // 思考配置；为空表示未配置，simple-list 不返回
  }

  /** AI 模型的思考配置 */
  export interface ModelReasoningConfig {
    levels: ModelReasoningLevel[]; // 档位数组，从低到高；为空表示清空
    defaultLevel?: string; // 默认档位
  }

  /** AI 模型的思考档位 */
  export interface ModelReasoningLevel {
    level: string; // 档位值
    options: Record<string, unknown>; // 思考参数
  }

  /** AI 模型验证结果 */
  export interface ModelTest {
    success: boolean; // 是否验证通过
    type: number; // 模型类型
    message: string; // 结果说明，失败时为根因
    elapsedMs?: number; // 耗时，单位：毫秒
    dimension?: number; // 向量维度，仅嵌入模型
  }
}

/** 查询模型分页 */
export function getModelPage(params: PageParam) {
  return requestClient.get<PageResult<AiModelApi.Model>>('/ai1/model/page', {
    params,
  });
}

/** 获得模型列表 */
export function getModelSimpleList(type?: number, platform?: string) {
  return requestClient.get<AiModelApi.Model[]>('/ai1/model/simple-list', {
    params: {
      type,
      platform,
    },
  });
}

/** 查询模型详情 */
export function getModel(id: number) {
  return requestClient.get<AiModelApi.Model>(`/ai1/model/get?id=${id}`);
}

/** 新增模型 */
export function createModel(data: AiModelApi.Model) {
  return requestClient.post('/ai1/model/create', data);
}

/** 修改模型 */
export function updateModel(data: AiModelApi.Model) {
  return requestClient.put('/ai1/model/update', data);
}

/** 删除模型 */
export function deleteModel(id: number) {
  return requestClient.delete(`/ai1/model/delete?id=${id}`);
}

/** 验证模型：按类型实际调用一次（对话、嵌入、重排），文字识别只校验配置 */
export function testModel(id: number) {
  return requestClient.post<AiModelApi.ModelTest>(`/ai1/model/test?id=${id}`);
}

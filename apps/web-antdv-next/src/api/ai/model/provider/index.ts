import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiModelProviderApi {
  /** AI 模型供应商 */
  export interface Provider {
    id?: number; // 编号
    name: string; // 名称
    platform: string; // 平台，参见字典 ai_platform
    apiKey?: string; // API 密钥；查询时返回脱敏值，修改时留空表示不修改
    url?: string; // 自定义 API 地址
    headers?: Record<string, string>; // 请求 Header
    status: number; // 状态
    remark?: string; // 备注
    avatar?: string; // 头像
    createTime?: Date; // 创建时间
  }

  /** AI 模型供应商连通测试结果 */
  export interface ProviderConnect {
    connectable: boolean; // 是否连通
    httpCode?: number; // HTTP 状态码
    elapsedMs: number; // 测试耗时，单位：毫秒
    message: string; // 测试过程描述
  }

  /** 导入远程模型请求 */
  export interface ImportModelsReq {
    providerId: number; // 模型供应商编号
    models: string[]; // 模型标识数组
  }
}

/** 查询模型供应商分页 */
export function getModelProviderPage(params: PageParam) {
  return requestClient.get<PageResult<AiModelProviderApi.Provider>>(
    '/ai/model-provider/page',
    { params },
  );
}

/** 获得模型供应商精简列表 */
export function getModelProviderSimpleList() {
  return requestClient.get<AiModelProviderApi.Provider[]>(
    '/ai/model-provider/simple-list',
  );
}

/** 查询模型供应商详情 */
export function getModelProvider(id: number) {
  return requestClient.get<AiModelProviderApi.Provider>(
    `/ai/model-provider/get?id=${id}`,
  );
}

/** 新增模型供应商 */
export function createModelProvider(data: AiModelProviderApi.Provider) {
  return requestClient.post('/ai/model-provider/create', data);
}

/** 修改模型供应商 */
export function updateModelProvider(data: AiModelProviderApi.Provider) {
  return requestClient.put('/ai/model-provider/update', data);
}

/** 删除模型供应商 */
export function deleteModelProvider(id: number) {
  return requestClient.delete(`/ai/model-provider/delete?id=${id}`);
}

/** 测试模型供应商连通 */
export function testModelProvider(id: number) {
  return requestClient.post<AiModelProviderApi.ProviderConnect>(
    `/ai/model-provider/test?id=${id}`,
  );
}

/** 查询供应商的远程模型标识列表 */
export function getRemoteModelList(id: number) {
  return requestClient.get<string[]>(
    `/ai/model-provider/remote-model-list?id=${id}`,
  );
}

/** 导入远程模型，返回导入数量 */
export function importModels(data: AiModelProviderApi.ImportModelsReq) {
  return requestClient.post<number>('/ai/model-provider/import-models', data);
}

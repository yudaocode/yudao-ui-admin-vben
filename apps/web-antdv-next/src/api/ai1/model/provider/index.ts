import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiModelProviderApi {
  /** AI 模型供应商 */
  export interface Provider {
    id?: number; // 编号
    name: string; // 名称
    platform: string; // 平台，参见字典 ai1_platform
    apiKey?: string; // API 密钥
    url?: string; // 自定义 API 地址
    headers?: Record<string, string>; // 请求 Header
    status: number; // 状态
    remark?: string; // 备注
    avatar?: string; // 头像
    createTime?: Date; // 创建时间
  }

  /** AI 模型供应商的远程模型 */
  export interface RemoteModel {
    model: string; // 模型标识
    contextTokens?: number; // 上下文窗口 Token 数
    maxOutputTokens?: number; // 输出 Token 上限
  }

  /** AI 模型供应商导入的模型 */
  export interface ImportModel {
    model: string; // 模型标识
    contextTokens: number; // 上下文窗口 Token 数
    maxOutputTokens: number; // 输出 Token 上限
  }

  /** AI 模型供应商连通测试结果 */
  export interface ProviderConnect {
    connectable: boolean; // 是否连通
    httpCode?: number; // HTTP 状态码
    elapsedMs: number; // 测试耗时，单位：毫秒
    message: string; // 测试过程描述
  }
}

/** 查询模型供应商分页 */
export function getModelProviderPage(params: PageParam) {
  return requestClient.get<PageResult<AiModelProviderApi.Provider>>(
    '/ai1/model-provider/page',
    { params },
  );
}

/** 获得模型供应商精简列表，包含禁用的供应商；只返回编号、名称、平台、状态、头像，不含密钥、地址、请求头 */
export function getModelProviderSimpleList() {
  return requestClient.get<AiModelProviderApi.Provider[]>(
    '/ai1/model-provider/simple-list',
  );
}

/** 查询模型供应商详情 */
export function getModelProvider(id: number) {
  return requestClient.get<AiModelProviderApi.Provider>(
    `/ai1/model-provider/get?id=${id}`,
  );
}

/** 新增模型供应商 */
export function createModelProvider(data: AiModelProviderApi.Provider) {
  return requestClient.post<number>('/ai1/model-provider/create', data);
}

/** 修改模型供应商 */
export function updateModelProvider(data: AiModelProviderApi.Provider) {
  return requestClient.put('/ai1/model-provider/update', data);
}

/** 删除模型供应商 */
export function deleteModelProvider(id: number) {
  return requestClient.delete(`/ai1/model-provider/delete?id=${id}`);
}

/** 测试模型供应商连通 */
export function testModelProvider(id: number) {
  return requestClient.post<AiModelProviderApi.ProviderConnect>(
    `/ai1/model-provider/test?id=${id}`,
  );
}

/** 查询供应商的远程模型列表：上下文窗口、输出 Token 上限按供应商返回的元数据解析，用于导入时预填 */
export function getRemoteModelList(id: number) {
  return requestClient.get<AiModelProviderApi.RemoteModel[]>(
    `/ai1/model-provider/remote-model-list?id=${id}`,
  );
}

/** 查询供应商已导入的模型标识列表，含已停用的模型 */
export function getImportedModelList(id: number) {
  return requestClient.get<string[]>(
    `/ai1/model-provider/imported-model-list?id=${id}`,
  );
}

/** 导入远程模型，返回导入数量；每个模型必须带上下文窗口、输出 Token 上限 */
export function importModelList(data: {
  models: AiModelProviderApi.ImportModel[];
  providerId: number;
}) {
  return requestClient.post<number>(
    '/ai1/model-provider/import-model-list',
    data,
  );
}

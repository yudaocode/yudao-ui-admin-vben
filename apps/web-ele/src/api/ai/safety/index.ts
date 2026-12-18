import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** AI 敏感词配置分页 Request VO */
export interface AiSensitiveWordConfigPageReqVO extends PageParam {
  name?: string; // 配置名称，模糊匹配
  category?: number; // 分类，参见 ai1_sensitive_word_category 字典
  status?: number; // 状态，参见 CommonStatusEnum 枚举
}

/** AI 敏感词配置新增/修改 Request VO */
export interface AiSensitiveWordConfigSaveReqVO {
  id?: number; // 编号
  category: number; // 分类，参见 ai1_sensitive_word_category 字典
  name: string; // 配置名称
  description?: string; // 描述
  words?: string[]; // 敏感词
  action: number; // 命中动作，参见 AiSensitiveWordActionEnum 枚举
  replacement?: string; // 替换文本：命中动作为替换时必填
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** AI 敏感词配置 Response VO */
export interface AiSensitiveWordConfigRespVO {
  id: number; // 编号
  category: number; // 分类，参见 ai1_sensitive_word_category 字典
  name: string; // 配置名称
  description?: string; // 描述
  words?: string[]; // 敏感词；精简列表不返回
  action: number; // 命中动作，参见 AiSensitiveWordActionEnum 枚举
  replacement?: string; // 替换文本
  status: number; // 状态，参见 CommonStatusEnum 枚举
  createTime?: Date; // 创建时间
  updateTime?: Date; // 更新时间
}

/** 查询敏感词配置分页 */
export function getSensitiveWordConfigPage(
  params: AiSensitiveWordConfigPageReqVO,
) {
  return requestClient.get<PageResult<AiSensitiveWordConfigRespVO>>(
    '/ai1/sensitive-word-config/page',
    { params },
  );
}

/** 查询敏感词配置 */
export function getSensitiveWordConfig(id: number) {
  return requestClient.get<AiSensitiveWordConfigRespVO>(
    `/ai1/sensitive-word-config/get?id=${id}`,
  );
}

/** 查询已开启的敏感词配置精简列表：Agent 选用使用，不返回敏感词 */
export function getSimpleSensitiveWordConfigList() {
  return requestClient.get<AiSensitiveWordConfigRespVO[]>(
    '/ai1/sensitive-word-config/simple-list',
  );
}

/** 新增敏感词配置 */
export function createSensitiveWordConfig(
  data: AiSensitiveWordConfigSaveReqVO,
) {
  return requestClient.post<number>('/ai1/sensitive-word-config/create', data);
}

/** 更新敏感词配置 */
export function updateSensitiveWordConfig(
  data: AiSensitiveWordConfigSaveReqVO,
) {
  return requestClient.put<boolean>('/ai1/sensitive-word-config/update', data);
}

/** 更新敏感词配置状态 */
export function updateSensitiveWordConfigStatus(id: number, status: number) {
  return requestClient.put<boolean>(
    '/ai1/sensitive-word-config/update-status',
    null,
    { params: { id, status } },
  );
}

/** 删除敏感词配置 */
export function deleteSensitiveWordConfig(id: number) {
  return requestClient.delete<boolean>(
    `/ai1/sensitive-word-config/delete?id=${id}`,
  );
}

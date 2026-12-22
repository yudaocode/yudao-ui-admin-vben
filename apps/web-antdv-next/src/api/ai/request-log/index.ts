import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** AI 请求日志分页 Request VO */
export interface AiRequestLogPageReqVO extends PageParam {
  requestId?: string; // 请求编号（本地 UUID）
  userId?: number; // 用户编号
  bizType?: number; // 业务类型，参见 AiRequestLogBizTypeEnum 枚举，对应 ai_request_log_biz_type 字典
  agentId?: number; // Agent 编号
  sessionId?: number; // 会话编号
  platform?: string; // 平台，参见 AiPlatformEnum 枚举
  modelId?: number; // 模型编号
  model?: string; // 模型标识，模糊匹配
  status?: number; // 状态，参见 AiRequestLogStatusEnum 枚举，对应 ai_request_log_status 字典
  beginTime?: string[]; // 开始时间
}

/** AI 请求日志 Response VO */
export interface AiRequestLogRespVO {
  id: number; // 编号
  requestId: string; // 请求编号（服务端生成的 UUID）
  userId?: number; // 用户编号
  userNickname?: null | string; // 用户昵称，用户不存在时为空
  bizType: number; // 业务类型，参见 AiRequestLogBizTypeEnum 枚举，对应 ai_request_log_biz_type 字典
  bizId?: null | number; // 业务编号
  agentId?: null | number; // Agent 编号，非 Session 请求为空
  sessionId?: null | number; // 会话编号，非 Session 请求为空
  platform: string; // 模型平台，参见 AiPlatformEnum 枚举
  modelId?: null | number; // 模型编号
  model: string; // 模型标识
  status: number; // 状态，参见 AiRequestLogStatusEnum 枚举，对应 ai_request_log_status 字典
  errorMessage?: null | string; // 错误信息
  beginTime: Date; // 开始时间
  endTime: Date; // 结束时间
  duration: number; // 耗时（毫秒）
  inputTokens?: null | number; // 输入 Token，未知为 null
  outputTokens?: null | number; // 输出 Token，未知为 null
  totalTokens?: null | number; // 合计 Token，未知为 null
  responseMetadata?: null | Record<string, any>; // 响应元数据快照
  createTime: Date; // 创建时间
}

/** AI 请求日志统计 Response VO */
export interface AiRequestLogStatisticsRespVO {
  requestCount: number; // 请求总数
  successCount: number; // 成功数
  failCount: number; // 失败数
  cancelCount: number; // 取消数
  inputTokens?: null | number; // 已知输入 Token 合计，没有任何已知值时为空
  outputTokens?: null | number; // 已知输出 Token 合计，没有任何已知值时为空
  totalTokens?: null | number; // 完整用量记录的合计 Token，没有完整用量记录时为空
  knownUsageCount: number; // 完整用量条数
  unknownUsageCount: number; // 用量未知条数
}

/** 查询请求日志分页 */
export function getRequestLogPage(params: AiRequestLogPageReqVO) {
  return requestClient.get<PageResult<AiRequestLogRespVO>>(
    '/ai/request-log/page',
    { params },
  );
}

/** 查询请求日志 */
export function getRequestLog(id: number) {
  return requestClient.get<AiRequestLogRespVO>(`/ai/request-log/get?id=${id}`);
}

/** 查询请求日志统计：统计全部匹配记录，不受分页影响 */
export function getRequestLogStatistics(params: AiRequestLogPageReqVO) {
  return requestClient.get<AiRequestLogStatisticsRespVO>(
    '/ai/request-log/statistics',
    { params },
  );
}

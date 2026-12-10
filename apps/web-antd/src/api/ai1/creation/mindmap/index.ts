import type { PageParam, PageResult } from '@vben/request';

import { useAppConfig } from '@vben/hooks';
import { fetchEventSource } from '@vben/request';
import { useAccessStore } from '@vben/stores';

import { requestClient } from '#/api/request';

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);
const accessStore = useAccessStore();

/** AI 思维导图分页 Request VO */
export interface AiMindMapPageReqVO extends PageParam {
  userId?: number; // 用户编号
  prompt?: string; // 生成内容提示
  createTime?: string[]; // 创建时间
}

/** AI 思维导图生成 Request VO */
export interface AiMindMapGenerateReqVO {
  prompt: string; // 思维导图内容提示
  modelId: number; // 模型编号，必须为启用的对话模型
}

/** AI 思维导图生成 Response VO：流式单帧的 CommonResult.data */
export interface AiMindMapGenerateRespVO {
  id: number; // 思维导图编号
  content: string; // 本次生成的内容片段；仅携带用量的尾帧为空字符串
  inputTokens: null | number; // 输入 Token，未知为空
  outputTokens: null | number; // 输出 Token，未知为空
  totalTokens: null | number; // 合计 Token，未知为空
}

/** AI 思维导图 Response VO */
export interface AiMindMapRespVO {
  id: number; // 编号
  userId: number; // 用户编号
  prompt: string; // 生成内容提示
  generatedContent?: string; // 生成的思维导图内容
  platform: string; // 平台，参见 AiPlatformEnum 枚举
  model: string; // 模型
  errorMessage?: string; // 错误信息
  requestId?: string; // 请求编号（本地 UUID）
  inputTokens?: null | number; // 输入 Token 数，未知为空
  outputTokens?: null | number; // 输出 Token 数，未知为空
  totalTokens?: null | number; // 合计 Token 数，未知为空
  createTime: Date; // 创建时间
}

/** 生成思维导图（流式） */
export function generateMindMap({
  data,
  onClose,
  onMessage,
  onError,
  ctrl,
}: {
  ctrl: AbortController;
  data: AiMindMapGenerateReqVO;
  onClose?: (...args: any[]) => void;
  onError?: (...args: any[]) => void;
  onMessage?: (res: any) => void;
}) {
  const token = accessStore.accessToken;
  return fetchEventSource(`${apiURL}/ai1/mind-map/generate-stream`, {
    method: 'post',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    openWhenHidden: true,
    body: JSON.stringify(data),
    onmessage: onMessage,
    onerror: onError,
    onclose: onClose,
    signal: ctrl.signal,
  });
}

/** 查询思维导图分页 */
export function getMindMapPage(params: AiMindMapPageReqVO) {
  return requestClient.get<PageResult<AiMindMapRespVO>>(
    `/ai1/mind-map/page`,
    { params },
  );
}

/** 删除思维导图 */
export function deleteMindMap(id: number) {
  return requestClient.delete<boolean>(`/ai1/mind-map/delete?id=${id}`);
}

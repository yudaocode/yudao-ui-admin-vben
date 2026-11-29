import type { AiWriteTypeEnum } from '@vben/constants';
import type { PageParam, PageResult } from '@vben/request';

import { useAppConfig } from '@vben/hooks';
import { fetchEventSource } from '@vben/request';
import { useAccessStore } from '@vben/stores';

import { requestClient } from '#/api/request';

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);
const accessStore = useAccessStore();

export namespace AiWriteApi {
  /** 写作场景参数：只在部分场景使用，服务端只保存本场景的键 */
  export interface SceneParams {
    period?: string; // 周报：周期
    role?: string; // 周报：岗位 / 团队
    audience?: string; // 小红书：目标受众
    style?: string; // 小红书：风格
    emoji?: boolean; // 小红书：是否使用 emoji
    tagCount?: number; // 小红书：话题标签数
    mode?: string; // 润色 / 改写：处理方式
    sourceLanguage?: number; // 翻译：源语言，1 为自动检测（字典 ai1_write_language）
    targetLanguage?: number; // 翻译：目标语言（字典 ai1_write_language）
    domain?: string; // 翻译：领域
    preserveFormat?: boolean; // 翻译：是否保留格式
  }

  export interface Write {
    id?: number;
    type: AiWriteTypeEnum; // 写作场景
    modelId?: number; // 模型编号，必须为启用的对话模型
    prompt: string; // 写作主题 / 要求 / 回复要点 / 补充说明（按场景）
    originalContent: string; // 原文 / 本周完成事项（按场景）
    length?: number; // 长度
    format?: number; // 格式
    tone?: number; // 语气
    language?: number; // 输出语言
    sceneParams?: null | SceneParams; // 场景参数，旧记录为 null
    userId?: number; // 用户编号
    platform?: string; // 平台
    model?: string; // 模型
    generatedContent?: string; // 生成的内容
    errorMessage?: string; // 错误信息
    inputTokens?: null | number; // 输入 Token，未知为 null
    outputTokens?: null | number; // 输出 Token，未知为 null
    totalTokens?: null | number; // 合计 Token，未知为 null
    createTime?: Date; // 创建时间
  }

  export interface AiWritePageReqVO extends PageParam {
    userId?: number; // 用户编号
    type?: AiWriteTypeEnum; //  写作类型
    platform?: string; // 平台
    createTime?: [string, string]; // 创建时间
  }

  /** 写作生成的 Stream 响应 */
  export interface WriteGenerateResp {
    id: number; // 写作编号
    content: string; // 本次增量内容；仅携带用量的尾帧为空字符串
    inputTokens: null | number; // 输入 Token，未知为 null
    outputTokens: null | number; // 输出 Token，未知为 null
    totalTokens: null | number; // 合计 Token，未知为 null
  }
}

/** 写作 Stream */
export function writeStream({
  data,
  onClose,
  onMessage,
  onError,
  ctrl,
}: {
  ctrl: AbortController;
  data: Partial<AiWriteApi.Write>;
  onClose?: (...args: any[]) => void;
  onError?: (...args: any[]) => void;
  onMessage?: (res: any) => void;
}) {
  const token = accessStore.accessToken;
  return fetchEventSource(`${apiURL}/ai1/write/generate-stream`, {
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

/** 获取写作列表 */
export function getWritePage(params: AiWriteApi.AiWritePageReqVO) {
  return requestClient.get<PageResult<AiWriteApi.Write>>(`/ai1/write/page`, {
    params,
  });
}

/** 删除写作记录 */
export function deleteWrite(id: number) {
  return requestClient.delete(`/ai1/write/delete`, { params: { id } });
}

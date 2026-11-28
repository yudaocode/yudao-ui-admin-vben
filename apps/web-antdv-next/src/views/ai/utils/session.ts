import type { AiSessionMessageApi } from '#/api/ai/session/message';

import { AiSessionMessagePartTypeEnum } from '@vben/constants';

/**
 * AI 会话页的消息：在接口返回的消息上，补充页面接收流时的临时状态
 *
 * errorMessage、interrupted 是页面接收 SSE 时产生的临时状态，后端没有这两个字段，所以不放进 API 类型
 */
export interface AiSessionMessageItem
  extends AiSessionMessageApi.SessionMessage {
  errorMessage?: string; // 错误提示：来自 SSE 的 error 事件，不落库
  interrupted?: boolean; // 是否已中断接收：切换会话、断线时标记，服务端可能仍在生成
}

/** 获得会话消息的正文：只拼接正文片段，不含思考、工具 */
export function getSessionMessageText(
  message: Pick<AiSessionMessageApi.SessionMessage, 'parts'>,
): string {
  return (message.parts || [])
    .filter((part) => part.type === AiSessionMessagePartTypeEnum.TEXT)
    .map((part) => part.text)
    .join('');
}

/** 获得会话消息去重后的网页：按非空链接去重，保留首次出现的；没有链接但有标题或摘要的结果逐条保留 */
export function getSessionWebPages(
  pages?: AiSessionMessageApi.SessionMessageWebPage[],
) {
  const urls = new Set<string>();
  return (pages || []).filter((page) => {
    const url = (page.url || '').trim();
    if (!url) {
      return !!(page.title || page.name || page.summary || page.snippet);
    }
    if (urls.has(url)) {
      return false;
    }
    urls.add(url);
    return true;
  });
}

/** 获得会话消息的知识引用文案：全部带知识库编号时按知识库计数，否则按引用条数计数；没有引用时为空 */
export function getSessionKnowledgeLabel(
  chunks?: AiSessionMessageApi.SessionMessageChunk[],
) {
  const list = chunks || [];
  if (list.length === 0) {
    return '';
  }
  if (list.some((chunk) => chunk.knowledgeId === null || chunk.knowledgeId === undefined)) {
    return `${list.length} 条知识引用`;
  }
  return `${new Set(list.map((chunk) => chunk.knowledgeId)).size} 个知识库`;
}

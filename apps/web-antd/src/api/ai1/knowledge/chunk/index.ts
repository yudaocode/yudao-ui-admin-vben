import type { PageParam, PageResult } from '@vben/request';

import type { AiKnowledgeDocumentApi } from '../document';
import type { AiKnowledgeApi } from '../index';

import { requestClient } from '#/api/request';

export namespace AiKnowledgeChunkApi {
  /** AI 知识库分段 */
  export interface KnowledgeChunk {
    id: number; // 编号
    knowledgeId: number; // 知识库编号
    documentId: number; // 文档编号
    documentName?: string; // 文档名称
    content: string; // 分段内容
    contentLength: number; // 分段内容长度
    tokens: number; // token 数量
    vectorId?: string; // 向量库编号
    retrievalCount: number; // 召回次数
    status: number; // 状态：0 启用；1 禁用
    sort?: number; // 序号
    paragraphIndex?: number; // 段落序号
    source?: number; // 来源：10 TEXT 文档正文；20 IMAGE 图片（图注、OCR）
    createTime: number; // 创建时间
  }

  /** 召回测试：本次参数（searchConfig 全部可空，逐字段回落到库配置） */
  export interface KnowledgeChunkSearchReq {
    knowledgeId: number; // 知识库编号
    content: string; // 查询内容
    searchConfig?: AiKnowledgeApi.KnowledgeSearchConfig; // 检索配置
    rerankModelId?: number; // 空=用库配置
    retrievalMode?: string; // 本次检索模式（只作用于本次请求，不保存）；空=用库配置
  }

  /** 召回测试：邻近分段 */
  export interface KnowledgeChunkNeighbor {
    chunkId: number; // 分段编号
    sort?: number; // 序号
    content: string; // 内容
  }

  /** 召回测试：图片证据 */
  export interface KnowledgeChunkSearchImage {
    id: number; // 编号
    url: string; // 地址
    pageNo?: number; // 页码
    caption?: string; // 图注
    figureNo?: string; // 图号
    figureTitle?: string; // 图题
    sectionTitle?: string; // 章节
    ocrText?: string; // OCR 文本
  }

  /** 召回测试：命中结果 */
  export interface KnowledgeChunkSearchItem {
    chunkId: number;
    documentId: number;
    documentName?: string;
    knowledgeId: number;
    sort?: number;
    paragraphIndex?: number;
    source?: number; // 10 TEXT；20 IMAGE
    content: string;
    contentLength?: number;
    tokens?: number;
    score?: number; // 最终排序分
    vectorScore?: number;
    vectorRank?: number;
    keywordScore?: number;
    keywordRank?: number;
    fusedScore?: number;
    rerankScore?: number;
    route?: string; // VECTOR / KEYWORD / BOTH
    neighborBefore?: KnowledgeChunkNeighbor[];
    neighborAfter?: KnowledgeChunkNeighbor[];
    images?: KnowledgeChunkSearchImage[];
  }

  /** 召回测试：整体响应 */
  export interface KnowledgeChunkSearchResp {
    mode: string; // 本次实际执行的路由：混合模式单路失败时为成功的那一路
    degraded: boolean;
    degradeReasons?: string[];
    effective?: {
      rerankModelId?: number;
      retrievalMode?: string; // 请求的检索模式：本次覆盖值或库配置
      searchConfig: AiKnowledgeApi.KnowledgeSearchConfig;
    };
    diagnostics?: {
      costMs?: {
        embeddingAndVector?: number;
        fusion?: number;
        keyword?: number;
        neighbor?: number;
        rerank?: number;
        total?: number;
      };
      fusedCount?: number;
      keywordCount?: number;
      rerankCount?: number;
      vectorCount?: number;
    };
    list: KnowledgeChunkSearchItem[];
  }

  /** 召回对比：失败结果 */
  export interface KnowledgeChunkSearchFailure {
    failed: true;
    code: number;
    msg: string;
  }

  /** 分段预览请求 */
  export type KnowledgeChunkSplitReq =
    AiKnowledgeDocumentApi.KnowledgeDocumentChunkRule & {
      fileType?: string;
      knowledgeId: number;
      url: string;
    };
}

/** 查询知识库分段分页 */
export function getKnowledgeChunkPage(params: PageParam) {
  return requestClient.get<PageResult<AiKnowledgeChunkApi.KnowledgeChunk>>(
    '/ai1/knowledge/chunk/page',
    { params },
  );
}

/** 查询知识库分段详情 */
export function getKnowledgeChunk(id: number) {
  return requestClient.get<AiKnowledgeChunkApi.KnowledgeChunk>(
    `/ai1/knowledge/chunk/get?id=${id}`,
  );
}

/** 删除知识库分段 */
export function deleteKnowledgeChunk(id: number) {
  return requestClient.delete(`/ai1/knowledge/chunk/delete?id=${id}`);
}

/** 新增知识库分段 */
export function createKnowledgeChunk(
  data: Partial<AiKnowledgeChunkApi.KnowledgeChunk>,
) {
  return requestClient.post('/ai1/knowledge/chunk/create', data);
}

/** 修改知识库分段 */
export function updateKnowledgeChunk(
  data: Partial<AiKnowledgeChunkApi.KnowledgeChunk>,
) {
  return requestClient.put('/ai1/knowledge/chunk/update', data);
}

/** 修改知识库分段状态 */
export function updateKnowledgeChunkStatus(data: {
  id: number;
  status: number;
}) {
  return requestClient.put('/ai1/knowledge/chunk/update-status', data);
}

/** 导入第二步：分段预览（智能分段会调用模型） */
export function splitContent(data: AiKnowledgeChunkApi.KnowledgeChunkSplitReq) {
  return requestClient.post<AiKnowledgeChunkApi.KnowledgeChunk[]>(
    '/ai1/knowledge/chunk/split',
    data,
  );
}

/** 智能分段预计调用模型次数（只解析，不调用模型；非智能分段为 0） */
export function estimateSplitCalls(
  data: AiKnowledgeChunkApi.KnowledgeChunkSplitReq,
) {
  return requestClient.post<{ estimatedModelCalls: number }>(
    '/ai1/knowledge/chunk/split-estimate',
    data,
  );
}

/** 召回测试 */
export function searchKnowledgeChunk(
  data: AiKnowledgeChunkApi.KnowledgeChunkSearchReq,
) {
  return requestClient.post<AiKnowledgeChunkApi.KnowledgeChunkSearchResp>(
    '/ai1/knowledge/chunk/search',
    data,
  );
}

/** 把业务错误（code 非 0，且不是需要登录处理的 401）转成成功响应里的失败结果，避免并行请求各自弹出全局错误 */
function toCompareResponse(raw: any) {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  if (
    data &&
    typeof data.code === 'number' &&
    data.code !== 0 &&
    data.code !== 401
  ) {
    return {
      code: 0,
      data: { failed: true, code: data.code, msg: data.msg || '检索失败' },
    };
  }
  return data;
}

/** 召回对比：同一问题按指定检索模式检索；业务失败不弹全局提示，返回 { failed, msg } 供页面就地展示 */
export function searchKnowledgeChunkForCompare(
  data: AiKnowledgeChunkApi.KnowledgeChunkSearchReq,
) {
  return requestClient.post<
    | AiKnowledgeChunkApi.KnowledgeChunkSearchFailure
    | AiKnowledgeChunkApi.KnowledgeChunkSearchResp
  >('/ai1/knowledge/chunk/search', data, {
    transformResponse: [toCompareResponse],
  });
}

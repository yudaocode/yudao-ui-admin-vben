import type {
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO,
  AjDashboardDesignRespVO,
  AjDashboardGetDataReqVO,
  AjShareDocumentReqVO,
  AjShareDocumentRespVO,
  AjShareInfoRespVO,
  AjSharePrintReqVO,
  AjSharePrintRespVO,
  AjShareVerifyRespVO,
} from './types';

/**
 * AJ 报表匿名分享接口（/report/aj/share-access/*）的请求客户端。
 *
 * 不经过宿主的请求拦截器：不带登录令牌和租户头，遇到 401 不弹重新登录、不跳登录页；
 * 访问令牌放在请求头 Aj-Share-Token 里。各 Vben 应用按自己的接口地址创建一份，见 createAjShareAccessApi。
 */

/** 匿名分享接口错误：code 为后端业务码，没有收到应答时为 NETWORK_ERROR */
export class AjShareAccessApiError extends Error {
  code: number | string;

  constructor(code: number | string, message: string) {
    super(message);
    this.name = 'AjShareAccessApiError';
    this.code = code;
  }
}

/** 没有收到应答（网络错误、超时）时的错误码 */
export const NETWORK_ERROR_CODE = 'NETWORK_ERROR';

const INVALID_MESSAGE = '分享链接已失效或访问出错';

export interface AjShareAccessApiOptions {
  /** 接口地址前缀，如 /admin-api */
  baseURL: string;
  /** 单次请求超时（毫秒） */
  timeout: number;
}

interface SendOptions {
  body?: unknown;
  method: 'GET' | 'POST';
  params?: Record<string, string>;
  shareToken?: string;
  url: string;
}

/** 解析统一返回 { code, msg, data }：失败时抛出 AjShareAccessApiError */
function unwrap(body: any): any {
  if (!body || typeof body !== 'object') {
    throw new AjShareAccessApiError('NO_RESPONSE', INVALID_MESSAGE);
  }
  if (body.code !== 0 && body.code !== 200) {
    throw new AjShareAccessApiError(body.code, body.msg || INVALID_MESSAGE);
  }
  return body.data;
}

/** 读取 JSON 应答；不是 JSON 时返回 null */
async function readJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/** 创建匿名分享接口 */
export function createAjShareAccessApi(options: AjShareAccessApiOptions) {
  const baseURL = options.baseURL.replace(/\/+$/, '');

  /** 发出请求：HTTP 层失败时转成 AjShareAccessApiError，优先用后端的错误码和提示 */
  async function request(option: SendOptions): Promise<Response> {
    const query = option.params
      ? `?${new URLSearchParams(option.params).toString()}`
      : '';
    const headers: Record<string, string> = {};
    if (option.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (option.shareToken) {
      headers['Aj-Share-Token'] = option.shareToken;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeout);
    let response: Response;
    try {
      response = await fetch(`${baseURL}${option.url}${query}`, {
        body:
          option.body === undefined ? undefined : JSON.stringify(option.body),
        headers,
        credentials: 'omit',
        method: option.method,
        signal: controller.signal,
      });
    } catch {
      throw new AjShareAccessApiError(
        NETWORK_ERROR_CODE,
        '网络异常，请稍后重试',
      );
    } finally {
      clearTimeout(timer);
    }
    if (!response.ok) {
      const body = await readJson(response);
      throw new AjShareAccessApiError(
        body?.code ?? response.status,
        body?.msg ||
          (response.status === 401 ? '分享链接已失效' : '网络异常，请稍后重试'),
      );
    }
    return response;
  }

  async function send<T>(option: SendOptions): Promise<T> {
    const response = await request(option);
    return unwrap(await readJson(response)) as T;
  }

  /** 取文件流：失败时后端返回 JSON，按统一返回解析出错误 */
  async function receiveFile(option: SendOptions): Promise<Blob> {
    const response = await request(option);
    const blob = await response.blob();
    const contentType = (
      response.headers.get('content-type') ||
      blob.type ||
      ''
    ).toLowerCase();
    if (!contentType.includes('application/json')) {
      return blob;
    }
    let body: any;
    try {
      body = JSON.parse(await blob.text());
    } catch {
      body = null;
    }
    unwrap(body);
    throw new AjShareAccessApiError('NO_RESPONSE', INVALID_MESSAGE);
  }

  return {
    /** 查询分享基本信息：不存在、已禁用、已过期时统一返回链接已失效 */
    getShareAccessInfo(code: string) {
      return send<AjShareInfoRespVO>({
        method: 'GET',
        url: '/report/aj/share-access/get',
        params: { code },
      });
    },
    /** 校验分享码，换取访问令牌：没有分享码时 password 传空串 */
    verifyShareAccess(code: string, password?: string) {
      return send<AjShareVerifyRespVO>({
        method: 'POST',
        url: '/report/aj/share-access/verify',
        body: { code, password: password || '' },
      });
    },
    /** 查询大屏设计内容（匿名）：报表不存在时返回空对象 */
    getShareDashboard(shareToken: string) {
      return send<AjDashboardDesignRespVO>({
        method: 'GET',
        url: '/report/aj/share-access/dashboard',
        shareToken,
      });
    },
    /** 大屏组件取数（匿名）：数据集必须是该大屏已保存组件引用的 */
    getShareDashboardData(shareToken: string, data: AjDashboardGetDataReqVO) {
      return send<AjDashboardDataRespVO>({
        method: 'POST',
        url: '/report/aj/share-access/dashboard-data',
        body: data,
        shareToken,
      });
    },
    /** 大屏表格分页取数（匿名）：contextData 带 pageNo、pageSize */
    getShareDashboardDataPage(
      shareToken: string,
      data: AjDashboardGetDataReqVO,
    ) {
      return send<AjDashboardDataPageRespVO>({
        method: 'POST',
        url: '/report/aj/share-access/dashboard-data-page',
        body: data,
        shareToken,
      });
    },
    /** 查询数据报表（匿名）：还没保存过内容时返回空 */
    getShareDocument(shareToken: string) {
      return send<AjShareDocumentRespVO | null>({
        method: 'GET',
        url: '/report/aj/share-access/document',
        shareToken,
      });
    },
    /** 预览数据报表（匿名） */
    previewShareDocument(shareToken: string, data: AjShareDocumentReqVO) {
      return send<AjShareDocumentRespVO>({
        method: 'POST',
        url: '/report/aj/share-access/document-preview',
        body: data,
        shareToken,
      });
    },
    /** 导出数据报表（匿名）：返回文件流 */
    exportShareDocument(shareToken: string, data: AjShareDocumentReqVO) {
      return receiveFile({
        method: 'POST',
        url: '/report/aj/share-access/document-export',
        body: data,
        shareToken,
      });
    },
    /** 打印数据报表（匿名）：目前只支持 Word 报表，返回 PDF 文件流 */
    printShareDocument(shareToken: string, data: AjShareDocumentReqVO) {
      return receiveFile({
        method: 'POST',
        url: '/report/aj/share-access/document-print',
        body: data,
        shareToken,
      });
    },
    /** 查询打印模板（匿名） */
    getSharePrint(shareToken: string) {
      return send<AjSharePrintRespVO | null>({
        method: 'GET',
        url: '/report/aj/share-access/print',
        shareToken,
      });
    },
    /** 打印模板取数（匿名）：没有关联数据集时返回空数组 */
    getSharePrintData(shareToken: string, data: AjSharePrintReqVO = {}) {
      return send<Record<string, any>[]>({
        method: 'POST',
        url: '/report/aj/share-access/print-data',
        body: data,
        shareToken,
      });
    },
  };
}

/** 匿名分享接口 */
export type AjShareAccessApi = ReturnType<typeof createAjShareAccessApi>;

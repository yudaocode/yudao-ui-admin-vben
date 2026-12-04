/**
 * 大屏查看器（后台预览、匿名分享共用）的取详情与组件取数：
 * 在分享页内（有分享上下文）或收到分享令牌时只走匿名接口（请求头 Aj-Share-Token，不带登录令牌和租户头，遇 401 不跳登录页），
 * 令牌失效、为空时拒绝取数，不退回管理端接口；都没有时（后台预览）走管理端接口。
 * 返回值、失败时抛出的错误与宿主接口相同；管理端组件取数失败时，宿主交给调用方提示的错误（host.isSilentDataError）
 * 由这里合并提示后原样抛出。
 *
 * 与源的差异：源工程用模块级的分享令牌（setShareAccessToken）和宿主全局的接口、登录信息；
 * 这里按查看器实例创建（createDashboardDataAccess），接口、登录身份来自宿主适配（host），
 * 匿名分享优先用分享页 provide 的 AjShareAccessContext（令牌失效时由它通知分享页，代替源的 setShareAccessRejectedHandler），
 * 查看器、设计器 provide 给渲染组件（useWidget）inject。
 */
import type { InjectionKey } from 'vue';

import type { AjShareAccessContext } from '../../../../../share-access-context';
import type {
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO,
  AjDashboardDesignRespVO,
  AjDashboardGetDataReqVO,
  AjDashboardHost,
} from '../../../host/types';

import { inject } from 'vue';

import { useAjDashboardHost } from '../../../host/context';
import { useMessage } from '../../../shims/message';

/** 一个查看器（或设计器）实例的取数入口 */
export interface DashboardDataAccess {
  /** 当前取数的访问身份：只有身份相同的取数才能共用同一个在途请求（见 widgetData.ts） */
  getDataAccessScope: () => unknown[];
  /** 获得大屏设计 */
  getDashboard: (reportCode: string) => Promise<AjDashboardDesignRespVO>;
  /** 获得组件数据 */
  getDashboardData: (
    data: AjDashboardGetDataReqVO,
    reportCode?: string,
  ) => Promise<AjDashboardDataRespVO>;
  /** 获得表格的一页数据 */
  getDashboardDataPage: (
    data: AjDashboardGetDataReqVO,
    reportCode?: string,
  ) => Promise<AjDashboardDataPageRespVO>;
}

export const DASHBOARD_DATA_ACCESS_KEY: InjectionKey<DashboardDataAccess> =
  Symbol('ajDashboardDataAccess');

/** 管理端取数的请求体带上当前大屏的编码；匿名分享分支不调用 */
const withReportCode = (data: AjDashboardGetDataReqVO, reportCode?: string) =>
  reportCode ? { ...data, reportCode } : data;

/** 管理端取数失败的合并提示：同一大屏、同样的错误在这段时间内只提示一次 */
const DATA_ERROR_MERGE_MS = 3000;
const dataErrorShownAt = new Map<string, number>(); // key 为「大屏编码 + 错误文字」，value 为提示时间

/**
 * 提示管理端取数失败：多个组件同时取数失败时（各自发请求），同一大屏、同样的错误只保留第一次提示，不同错误分别提示。
 * 只处理宿主交给调用方提示的错误（host.isSilentDataError）；宿主已提示的错误、401 登出、请求取消，不在这里提示
 */
const notifyDataError = (
  host: AjDashboardHost,
  reportCode: string | undefined,
  error: unknown,
) => {
  const message = (error as null | { message?: unknown })?.message;
  if (
    !host.isSilentDataError?.(error) ||
    !message ||
    typeof message !== 'string'
  ) {
    return;
  }
  const now = Date.now();
  dataErrorShownAt.forEach((time, key) => {
    if (now - time >= DATA_ERROR_MERGE_MS) {
      dataErrorShownAt.delete(key);
    }
  });
  const key = `${reportCode || ''}\n${message}`;
  if (dataErrorShownAt.has(key)) {
    return;
  }
  dataErrorShownAt.set(key, now);
  // 与宿主请求封装的业务错误提示一致
  useMessage().notifyError(message);
};

/**
 * 创建取数入口
 *
 * @param host 宿主适配
 * @param share 匿名分享：context 为分享页 provide 的上下文（优先），token 为查看器收到的 shareToken 属性；都为空时走管理端接口
 */
export function createDashboardDataAccess(
  host: AjDashboardHost,
  share: { context?: AjShareAccessContext | null; token?: () => string } = {},
): DashboardDataAccess {
  /** 当前的分享访问令牌：有分享上下文时只认上下文的令牌（失效时为空），不退回查看器属性 */
  const shareToken = () =>
    share.context ? share.context.token.value : share.token?.() || '';

  /**
   * 是否为匿名分享：在分享页内（有上下文）或收到了分享令牌。
   * 一旦是匿名分享，令牌失效、为空时也只走匿名分支并拒绝取数，不退回管理端接口
   */
  const isShare = () => !!share.context || !!share.token?.();

  const shareApi = () => {
    if (!host.shareApi) {
      throw new Error('宿主未提供 shareApi，无法以匿名分享方式取数');
    }
    return host.shareApi;
  };

  /**
   * 调用匿名接口：令牌为空（已失效、续期中或分享页已离开）时直接拒绝，不发请求；
   * 有分享上下文时交给它（被拒绝时通知分享页），否则直接带令牌调用。同步异常也以 reject 返回
   */
  const callShare = <T>(fn: (token: string) => Promise<T>): Promise<T> => {
    const token = shareToken();
    if (!token) {
      return Promise.reject(new Error('分享访问已失效，请重新打开分享链接'));
    }
    try {
      return share.context ? share.context.call(fn) : fn(token);
    } catch (error) {
      return Promise.reject(error);
    }
  };

  return {
    getDataAccessScope() {
      if (isShare()) {
        return ['share', shareToken()];
      }
      return ['admin', ...(host.getAccessScope?.() ?? [])];
    },
    getDashboard(reportCode) {
      if (isShare()) {
        return callShare((token) => shareApi().getShareDashboard(token));
      }
      return host.api.getDashboardDesign(reportCode);
    },
    /**
     * 管理端取数失败按大屏合并后提示（见 notifyDataError），再原样抛出；匿名分享不变
     * @param reportCode 当前大屏的编码：管理端取数的请求体必须带它（后端按它校验大屏的查看权限和可见范围，不带会被拒绝），
     *                   也用于合并提示；匿名分享取数由令牌决定大屏，不带
     */
    getDashboardData(data, reportCode) {
      if (isShare()) {
        return callShare((token) =>
          shareApi().getShareDashboardData(token, data),
        );
      }
      return host.api
        .getDashboardData(withReportCode(data, reportCode))
        .catch((error) => {
          notifyDataError(host, reportCode, error);
          throw error;
        });
    },
    /** contextData 带 pageNo、pageSize，返回当前页的行和全部行数；失败的提示同 getDashboardData */
    getDashboardDataPage(data, reportCode) {
      if (isShare()) {
        return callShare((token) =>
          shareApi().getShareDashboardDataPage(token, data),
        );
      }
      return host.api
        .getDashboardDataPage(withReportCode(data, reportCode))
        .catch((error) => {
          notifyDataError(host, reportCode, error);
          throw error;
        });
    },
  };
}

/** 渲染组件取当前查看器（设计器）的取数入口；没有提供时按宿主适配走管理端接口 */
export function useDashboardDataAccess(): DashboardDataAccess {
  return (
    inject(DASHBOARD_DATA_ACCESS_KEY, null) ??
    createDashboardDataAccess(useAjDashboardHost())
  );
}

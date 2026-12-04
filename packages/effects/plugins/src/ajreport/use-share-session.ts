import type { AjShareAccessApi } from './share-access';
import type { AjShareAccessInfoVO, AjShareAccessTokenVO } from './types';

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import {
  AJ_REPORT_TYPE,
  AJ_SHARE_TOKEN_MAX_RETRY,
  getShareTokenRefreshDelay,
  getShareTokenRetryDelay,
} from './constants';
import { NETWORK_ERROR_CODE } from './share-access';
import {
  createAjShareAccessContext,
  provideAjShareAccessContext,
} from './share-access-context';

/** 访问令牌在 sessionStorage 里的键前缀；只存短时令牌和到期时刻，不存分享码 */
const STORAGE_KEY_PREFIX = 'ajreport:share-access:';

/** 分享页状态：加载中、失效、输分享码、展示报表 */
export type AjShareSessionState = 'invalid' | 'loading' | 'password' | 'ready';

export interface AjShareSessionOptions {
  /** 匿名分享接口 */
  api: AjShareAccessApi;
  /** 分享编码，取自路由 */
  shareCode: () => string;
  /** 提示错误（组件库各自实现） */
  notifyError: (message: string) => void;
  /** 提示警告（组件库各自实现） */
  notifyWarning: (message: string) => void;
}

/** 会话已被中断（离开页面或换了分享编码）：之后返回的请求结果一律丢弃 */
class AjShareSessionStaleError extends Error {
  constructor() {
    super('分享会话已结束');
  }
}

/** 是否为会话已中断而丢弃的结果：查看器据此不再提示 */
export function isAjShareSessionStale(error: unknown) {
  return error instanceof AjShareSessionStaleError;
}

/**
 * 匿名分享页的会话：取分享信息、校验分享码换访问令牌、令牌到期前续期、刷新页面后在有效期内免输分享码。
 *
 * 只管状态与请求，与组件库无关；分享页按 state 渲染失效页、输码页或对应类型的查看器。
 * 在分享页组件 setup 中调用：
 * 1. 按实例创建分享访问上下文并 provide，查看器 inject 后走匿名接口；不写任何模块级状态，管理端与其他分享实例不受影响；
 * 2. 挂载时开始；路由的分享编码变化（同一组件复用）时中断旧会话再重新开始；
 * 3. 中断（卸载、换分享编码）后：停止续期，进行中的请求返回后不再替换令牌、不写 sessionStorage、不切状态；
 * 4. 令牌过期：页面内有分享码（或分享无需分享码）时到期前自动续期，否则到期回到输码页；
 *    续期遇网络错误、5xx 在令牌到期前有限重试，其余错误（撤销、过期、锁定）切失效页。
 */
export function useAjShareSession(options: AjShareSessionOptions) {
  const { api, notifyError, notifyWarning } = options;

  const state = ref<AjShareSessionState>('loading');
  const errorMessage = ref('分享链接已失效'); // 失效页的说明
  const passwordNotice = ref(''); // 回到输码页时的说明，例如「访问时间已到」
  const info = ref<AjShareAccessInfoVO>(); // 分享信息：报表名称、类型、是否需要分享码
  const password = ref(''); // 只保存在内存里，用于令牌到期前续期；刷新页面后不保留
  const verifying = ref(false); // 校验分享码中
  const accessToken = ref(''); // 当前访问令牌，传给查看器
  const viewerKey = ref(0); // 查看器的 key：重新校验后重建
  let tokenExpiresAt = 0; // 当前访问令牌的到期时刻（毫秒）
  let refreshTimer: ReturnType<typeof setTimeout> | undefined; // 续期定时器
  let retryCount = 0; // 本次续期遇到临时错误后已重试的次数，换到新令牌后清零
  let renewing: Promise<string> | undefined; // 进行中的续期：定时续期、查看器续期、取数被拒同时触发时共用一次
  let rejectedHandling: Promise<void> | undefined; // 正在处理的「取数被拒」，同一时刻只处理一次
  let generation = 0; // 会话代次：卸载或换分享编码时加一，旧代次的请求结果丢弃
  let originalTitle: string | undefined; // 进入前的页面标题，离开时还原

  const shareCode = computed(() => options.shareCode());
  /** 能自动续期：没有分享码的分享，或页面内存里还有本次输入的分享码 */
  const canRenew = computed(
    () => !info.value?.passwordRequired || !!password.value,
  );

  // 分享访问上下文：只属于本实例，查看器 inject 取用
  provideAjShareAccessContext(
    createAjShareAccessContext(accessToken, () => handleViewerRejected()),
  );

  /** 校验请求结果仍属于当前代次，否则抛出 AjShareSessionStaleError 丢弃 */
  function ensureCurrent(gen: number) {
    if (gen !== generation) {
      throw new AjShareSessionStaleError();
    }
  }

  // ========== 令牌的 sessionStorage 暂存（刷新页面时在令牌有效期内免输分享码） ==========

  function storageKey(code: string) {
    return STORAGE_KEY_PREFIX + code;
  }

  function saveStoredToken(code: string) {
    try {
      sessionStorage.setItem(
        storageKey(code),
        JSON.stringify({
          accessToken: accessToken.value,
          expiresAt: tokenExpiresAt,
        }),
      );
    } catch {
      // 存储不可用（隐私模式等）时只是刷新后要重新输入分享码
    }
  }

  function loadStoredToken(
    code: string,
  ): undefined | { accessToken: string; expiresAt: number } {
    try {
      const stored = JSON.parse(
        sessionStorage.getItem(storageKey(code)) || 'null',
      );
      if (
        stored &&
        typeof stored.accessToken === 'string' &&
        Number(stored.expiresAt) > 0
      ) {
        return {
          accessToken: stored.accessToken,
          expiresAt: Number(stored.expiresAt),
        };
      }
    } catch {
      // 内容损坏按没有处理
    }
    return undefined;
  }

  function clearStoredToken(code: string) {
    try {
      sessionStorage.removeItem(storageKey(code));
    } catch {
      // ignore
    }
  }

  // ========== 状态切换 ==========

  function clearRefreshTimer() {
    if (refreshTimer) {
      clearTimeout(refreshTimer);
      refreshTimer = undefined;
    }
  }

  /** 中断当前会话：停止续期、清空令牌，进行中的请求返回后丢弃 */
  function interrupt() {
    generation++;
    clearRefreshTimer();
    renewing = undefined;
    rejectedHandling = undefined;
    retryCount = 0;
    tokenExpiresAt = 0;
    accessToken.value = '';
  }

  /** 切到失效页并弹出提示 */
  function showInvalid(msg?: string, silent = false) {
    clearRefreshTimer();
    clearStoredToken(shareCode.value);
    accessToken.value = '';
    errorMessage.value = msg || '分享链接已失效';
    state.value = 'invalid';
    if (!silent) {
      notifyError(errorMessage.value);
    }
  }

  /** 回到输分享码页：令牌到期且页面内没有分享码可用于续期时 */
  function backToPassword(notice: string) {
    clearRefreshTimer();
    clearStoredToken(shareCode.value);
    accessToken.value = '';
    password.value = '';
    passwordNotice.value = notice;
    state.value = 'password';
  }

  /** 是否临时错误（网络错误、5xx）：令牌未到期时稍后重试，不切失效页 */
  function isTransientError(error: any) {
    const code = error?.code;
    return (
      code === NETWORK_ERROR_CODE ||
      (typeof code === 'number' && code >= 500 && code < 600)
    );
  }

  // ========== 令牌与续期 ==========

  /** 使用新的访问令牌：暂存并安排下次续期；查看器经上下文读到新令牌，不重建 */
  function applyToken(token: AjShareAccessTokenVO) {
    retryCount = 0;
    accessToken.value = token.accessToken;
    tokenExpiresAt = Date.now() + token.expiresIn * 1000;
    saveStoredToken(shareCode.value);
    scheduleRefresh();
  }

  /**
   * 重新校验并换取新的访问令牌；分享被撤销、过期或被锁定时切到失效页并抛出错误。
   * 同一时刻只发一次校验，其余调用共用结果
   *
   * @param silent 为 true 时不弹提示：由查看器调用，它会把抛出的错误自己提示出来，避免弹两次
   */
  function renewAccessToken(silent: boolean): Promise<string> {
    if (!renewing) {
      // 只清自己：中断后旧续期才返回时，不能把新会话正在进行的续期清掉
      const task: Promise<string> = doRenew(silent).finally(() => {
        if (renewing === task) {
          renewing = undefined;
        }
      });
      renewing = task;
    }
    return renewing;
  }

  async function doRenew(silent: boolean): Promise<string> {
    const gen = generation;
    if (!canRenew.value) {
      // 刷新页面后恢复的令牌没有分享码可用于续期：到期就回到输码页
      const notice = '访问时间已到，请重新输入分享码';
      backToPassword(notice);
      throw new Error(notice);
    }
    try {
      const token = await api.verifyShareAccess(
        shareCode.value,
        password.value,
      );
      ensureCurrent(gen);
      applyToken(token);
      return token.accessToken;
    } catch (error: any) {
      if (error instanceof AjShareSessionStaleError || gen !== generation) {
        throw error;
      }
      if (isTransientError(error) && scheduleRetry()) {
        // 网络抖动：令牌还没到期，过一会儿再试（有次数上限），不切失效页
        throw error;
      }
      showInvalid(error?.message, silent);
      throw error;
    }
  }

  /**
   * 传给 Excel、Word、PDF、打印模板查看器：匿名请求被拒（isShareAccessRejected）时先静默换令牌。
   *
   * 只为当前会话的当前令牌续期：
   * 1. 会话已中断（离开页面、换了分享编码、已切失效页或输码页）：抛 AjShareSessionStaleError，旧查看器迟到的失败不会对新会话发校验；
   * 2. 被拒的是已被换掉的旧令牌（续期前发出、续期后才返回）：直接返回当前令牌，不重复校验。
   * 换不到（撤销、过期、锁定）时由这里提示并切失效页，查看器随之卸载、不再重复提示；临时错误不提示，由仍在页面上的查看器提示
   *
   * @param usedToken 被拒请求所用的令牌；不传时按当前令牌处理
   */
  function refreshAccessToken(usedToken?: string): Promise<string> {
    if (state.value !== 'ready' || !accessToken.value) {
      return Promise.reject(new AjShareSessionStaleError());
    }
    if (usedToken && usedToken !== accessToken.value) {
      return Promise.resolve(accessToken.value);
    }
    return renewAccessToken(false);
  }

  /**
   * 查看器的匿名请求被服务端拒绝（令牌失效、分享撤销或过期）：立即重新校验，不等下一次续期。
   * 分享仍可用则换新令牌继续；已撤销、已过期则切到失效页。同一时刻多个组件被拒只处理一次。
   */
  function handleViewerRejected() {
    if (state.value !== 'ready' || rejectedHandling) {
      return;
    }
    const gen = generation;
    const task = (async () => {
      if (canRenew.value) {
        await renewAccessToken(false);
        return;
      }
      // 刷新页面后恢复的令牌没有分享码可用于续期：先确认分享本身是否还有效
      try {
        await api.getShareAccessInfo(shareCode.value);
      } catch (error: any) {
        if (gen === generation && !isTransientError(error)) {
          showInvalid(error?.message);
        }
        return;
      }
      if (gen === generation) {
        backToPassword('访问已失效，请重新输入分享码');
      }
    })()
      .catch(() => {})
      .finally(() => {
        if (rejectedHandling === task) {
          rejectedHandling = undefined;
        }
      });
    rejectedHandling = task;
  }

  /**
   * 续期遇到临时错误：令牌到期前隔一会儿重试，最多 AJ_SHARE_TOKEN_MAX_RETRY 次
   *
   * @return 是否安排了重试；令牌已到期或次数用完时返回 false，由调用方切失效页
   */
  function scheduleRetry() {
    const delay = getShareTokenRetryDelay(tokenExpiresAt - Date.now());
    if (delay < 0 || retryCount >= AJ_SHARE_TOKEN_MAX_RETRY) {
      return false;
    }
    retryCount++;
    clearRefreshTimer();
    refreshTimer = setTimeout(() => {
      renewAccessToken(false).catch(() => {});
    }, delay);
    return true;
  }

  /** 令牌到期前续期：按实际剩余时间安排，剩余再短也在到期前续期 */
  function scheduleRefresh() {
    clearRefreshTimer();
    const remainMs = tokenExpiresAt - Date.now();
    // 没有分享码可用于续期：到期时回到输码页
    const delay = canRenew.value
      ? getShareTokenRefreshDelay(remainMs)
      : Math.max(0, remainMs);
    refreshTimer = setTimeout(() => {
      renewAccessToken(false).catch(() => {});
    }, delay);
  }

  /** 校验分享码（没有设置分享码的分享传空）并进入查看器 */
  async function verify(gen: number) {
    const token = await api.verifyShareAccess(shareCode.value, password.value);
    ensureCurrent(gen);
    viewerKey.value++;
    state.value = 'ready';
    applyToken(token);
  }

  /** 刷新页面后：sessionStorage 里的令牌仍有效时直接进入查看器；服务端不认（已撤销、已失效）则丢弃 */
  async function tryRestore(gen: number): Promise<boolean> {
    const code = shareCode.value;
    const stored = loadStoredToken(code);
    if (!stored) {
      return false;
    }
    const remainMs = stored.expiresAt - Date.now();
    if (remainMs < 5000) {
      clearStoredToken(code);
      return false;
    }
    try {
      // 先用令牌取一次报表，确认服务端仍认可，再渲染查看器
      const reportType = info.value?.reportType;
      if (reportType === AJ_REPORT_TYPE.DASHBOARD) {
        await api.getShareDashboard(stored.accessToken);
      } else if (reportType === AJ_REPORT_TYPE.PRINT) {
        await api.getSharePrint(stored.accessToken);
      } else {
        // Excel、Word、PDF 报表共用数据报表的匿名接口
        await api.getShareDocument(stored.accessToken);
      }
    } catch {
      ensureCurrent(gen);
      clearStoredToken(code);
      return false;
    }
    ensureCurrent(gen);
    accessToken.value = stored.accessToken;
    tokenExpiresAt = stored.expiresAt;
    viewerKey.value++;
    state.value = 'ready';
    scheduleRefresh();
    return true;
  }

  /** 输分享码页点「查看报表」 */
  async function handleVerify() {
    // 按回车时表单提交会触发一次，防止重复提交（每次输错都会计入锁定次数）
    if (verifying.value) {
      return;
    }
    if (!password.value) {
      notifyWarning('请输入分享码');
      return;
    }
    const gen = generation;
    verifying.value = true;
    try {
      await verify(gen);
      passwordNotice.value = '';
    } catch (error: any) {
      if (!(error instanceof AjShareSessionStaleError)) {
        notifyError(error?.message || '分享码输入不正确');
      }
    } finally {
      verifying.value = false;
    }
  }

  /** 设置页面标题，首次设置时记下原标题，离开时还原 */
  function setTitle(title: string) {
    originalTitle ??= document.title;
    document.title = title;
  }

  /** 进入分享：取分享信息，按需恢复令牌、输分享码或直接校验 */
  async function init() {
    // 失效页的「重新访问」也从这里进入：先中断上一轮可能残留的续期
    interrupt();
    const gen = generation;
    if (!shareCode.value) {
      state.value = 'invalid';
      return;
    }
    state.value = 'loading';
    try {
      const shareInfo = await api.getShareAccessInfo(shareCode.value);
      ensureCurrent(gen);
      info.value = shareInfo;
      if (shareInfo.reportName) {
        setTitle(shareInfo.reportName);
      }
      if (shareInfo.passwordRequired) {
        if (await tryRestore(gen)) {
          return;
        }
        if (password.value) {
          // 失效页点「重新访问」：页面内存里还有本次输入的分享码，不必重输
          await verify(gen);
          return;
        }
        state.value = 'password';
        return;
      }
      await verify(gen);
    } catch (error: any) {
      if (error instanceof AjShareSessionStaleError || gen !== generation) {
        return;
      }
      showInvalid(error?.message);
    }
  }

  // 同一组件换了分享编码（站内跳转、地址栏修改）：旧分享的分享码、令牌、信息都不带到新分享
  watch(shareCode, (code, oldCode) => {
    if (code === oldCode) {
      return;
    }
    password.value = '';
    passwordNotice.value = '';
    info.value = undefined;
    void init();
  });

  onMounted(() => {
    void init();
  });

  /** 离开页面：中断会话（停止续期、丢弃之后返回的请求），还原页面标题 */
  onBeforeUnmount(() => {
    interrupt();
    if (originalTitle !== undefined) {
      document.title = originalTitle;
    }
  });

  return {
    accessToken,
    errorMessage,
    handleVerify,
    info,
    init,
    password,
    passwordNotice,
    refreshAccessToken,
    state,
    verifying,
    viewerKey,
  };
}

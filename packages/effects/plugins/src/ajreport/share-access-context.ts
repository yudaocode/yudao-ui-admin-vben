import type { InjectionKey, Ref } from 'vue';

import { inject, provide, readonly } from 'vue';

import { AJ_SHARE_LINK_INVALID_CODE } from './constants';

/**
 * 匿名分享的访问上下文：由分享页（useAjShareSession）按实例创建并 provide，查看器及其内部组件 inject 取用。
 *
 * 1. 注入到上下文的查看器：详情、取数走匿名接口（请求头 Aj-Share-Token，不带登录令牌和租户头）；
 *    没有注入（管理端预览）时 useAjShareAccessContext 返回 null，查看器走管理端接口。
 * 2. 状态只属于创建它的分享页实例：离开分享页、换分享编码时由分享页清空，不影响管理端调用和其他分享实例。
 */
export interface AjShareAccessContext {
  /** 当前的分享访问令牌（只读）；为空表示尚未取得或已失效 */
  readonly token: Readonly<Ref<string>>;
  /**
   * 以当前令牌调用匿名接口：被服务端拒绝（令牌失效、分享撤销或过期）时通知分享页，再原样抛出。
   * 只在拒绝的是仍在使用的令牌时通知：续期前发出、续期后才返回的旧请求不再触发
   */
  call: <T>(fn: (token: string) => Promise<T>) => Promise<T>;
}

/** 匿名分享请求被服务端拒绝时的回调，参数为原请求错误 */
export type AjShareAccessRejectedHandler = (error: unknown) => void;

const AJ_SHARE_ACCESS_CONTEXT_KEY: InjectionKey<AjShareAccessContext> = Symbol(
  'AjShareAccessContext',
);

/** 是否为「分享已失效」类拒绝：业务码 1003002191，或 HTTP / 业务 401 */
export function isShareAccessRejected(error: unknown) {
  const code = String((error as null | { code?: unknown })?.code);
  return code === AJ_SHARE_LINK_INVALID_CODE || code === '401';
}

/**
 * 创建分享访问上下文
 *
 * @param token 分享页实例持有的令牌
 * @param onRejected 分享被服务端拒绝时的回调（分享页立即重新校验）
 */
export function createAjShareAccessContext(
  token: Ref<string>,
  onRejected: AjShareAccessRejectedHandler,
): AjShareAccessContext {
  return {
    token: readonly(token),
    async call<T>(fn: (token: string) => Promise<T>): Promise<T> {
      const used = token.value;
      try {
        return await fn(used);
      } catch (error) {
        if (used && used === token.value && isShareAccessRejected(error)) {
          try {
            onRejected(error);
          } catch (handlerError) {
            console.error('分享失效处理失败', handlerError);
          }
        }
        throw error;
      }
    },
  };
}

/** 在分享页 setup 中提供上下文，子树内的查看器据此走匿名接口 */
export function provideAjShareAccessContext(context: AjShareAccessContext) {
  provide(AJ_SHARE_ACCESS_CONTEXT_KEY, context);
}

/** 查看器 setup 中取上下文：匿名分享页内返回上下文，管理端返回 null */
export function useAjShareAccessContext(): AjShareAccessContext | null {
  return inject(AJ_SHARE_ACCESS_CONTEXT_KEY, null);
}

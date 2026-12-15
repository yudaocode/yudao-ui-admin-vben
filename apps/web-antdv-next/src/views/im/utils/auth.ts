import { useAccessStore, useUserStore } from '@vben/stores';

/** 获取当前用户编号 */
export function getCurrentUserId(): number {
  return useUserStore().userInfo?.id ?? 0;
}

/** 获取刷新令牌 */
export function getRefreshToken(): null | string {
  return useAccessStore().refreshToken;
}

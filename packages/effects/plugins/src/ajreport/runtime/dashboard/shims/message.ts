import type { AjDashboardHostMessage } from '../host/types';

import { getCurrentInstance } from 'vue';

import { getActiveAjDashboardHost, useAjDashboardHost } from '../host/context';

/**
 * 同源 useMessage 里运行时用到的几项：由宿主的 host.message 按宿主的组件库提示（源为 Element Plus 的
 * ElMessage、ElMessageBox、ElNotification）。
 * 在 setup 里调用时绑定本实例注入的宿主；否则在提示时才读当前活动的宿主，setup 之外（定时器、事件回调）也能用。
 */
export function useMessage() {
  const bound = getCurrentInstance() ? getActiveAjDashboardHost() : null;
  const host = (): AjDashboardHostMessage =>
    (bound ?? useAjDashboardHost()).message;
  return {
    info(content: string) {
      host().info(content);
    },
    error(content: string) {
      host().error(content);
    },
    success(content: string) {
      host().success(content);
    },
    warning(content: string) {
      host().warning(content);
    },
    notifyError(content: string) {
      host().notifyError(content);
    },
    /** 确认框：确定时 resolve，取消时 reject（同 ElMessageBox.confirm） */
    confirm(content: string, tip?: string) {
      return host().confirm(content, tip || '系统提示');
    },
  };
}

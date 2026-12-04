import { getCurrentInstance } from 'vue';

import { ElMessage, ElMessageBox, ElNotification } from 'element-plus';

import { getActiveAjDashboardHost } from '../host/context';

/**
 * 同源 useMessage 里运行时用到的几项：宿主在 host.message 提供了就用宿主的（与宿主应用的提示风格一致），
 * 否则同源用 Element Plus 的 ElMessage、ElMessageBox、ElNotification。
 * 在 setup 里调用时绑定本实例注入的宿主；否则在提示时才读当前活动的宿主，setup 之外（定时器、事件回调）也能用。
 */
export function useMessage() {
  const bound = getCurrentInstance() ? getActiveAjDashboardHost() : null;
  const host = () => (bound ?? getActiveAjDashboardHost())?.message;
  return {
    info(content: string) {
      const fn = host()?.info;
      fn ? fn(content) : ElMessage.info(content);
    },
    error(content: string) {
      const fn = host()?.error;
      fn ? fn(content) : ElMessage.error(content);
    },
    success(content: string) {
      const fn = host()?.success;
      fn ? fn(content) : ElMessage.success(content);
    },
    warning(content: string) {
      const fn = host()?.warning;
      fn ? fn(content) : ElMessage.warning(content);
    },
    notifyError(content: string) {
      const fn = host()?.notifyError;
      fn ? fn(content) : ElNotification.error({ title: content });
    },
    /** 确认框：确定时 resolve，取消时 reject（同 ElMessageBox.confirm） */
    confirm(content: string, tip?: string) {
      const fn = host()?.confirm;
      if (fn) return fn(content, tip || '系统提示');
      return ElMessageBox.confirm(content, tip || '系统提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      });
    },
  };
}

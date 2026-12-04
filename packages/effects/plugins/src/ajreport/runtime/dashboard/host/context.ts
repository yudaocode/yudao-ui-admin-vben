import type { InjectionKey } from 'vue';

import type { AjDashboardHost } from './types';

import {
  getCurrentInstance,
  inject,
  onActivated,
  onBeforeUnmount,
  provide,
} from 'vue';

/**
 * 宿主适配的注入：查看器、设计器在 setup 里 provide，渲染组件、设计器子组件 inject。
 * 源实现里在 setup 之外调用的 checkPermi、提示、接口等（源工程里它们读全局 store）取当前活动的宿主：
 * 按挂载顺序记下已挂载的查看器、设计器的宿主，卸载时移除，keep-alive 重新激活时排到最前，取最近的一个。
 */
const AJ_DASHBOARD_HOST_KEY: InjectionKey<AjDashboardHost> =
  Symbol('AjDashboardHost');

const activeHosts: AjDashboardHost[] = [];

/** 移除一次登记（同一个宿主对象可能被多个实例提供，只移除本实例这一次） */
function removeActiveHost(host: AjDashboardHost) {
  const index = activeHosts.lastIndexOf(host);
  if (index !== -1) activeHosts.splice(index, 1);
}

/** 在查看器、设计器的 setup 里提供宿主适配；本实例卸载时撤销 */
export function provideAjDashboardHost(host: AjDashboardHost) {
  provide(AJ_DASHBOARD_HOST_KEY, host);
  activeHosts.push(host);
  onActivated(() => {
    removeActiveHost(host);
    activeHosts.push(host);
  });
  onBeforeUnmount(() => removeActiveHost(host));
}

/** setup 内取注入的宿主适配，否则取当前活动的；都没有时返回 null */
export function getActiveAjDashboardHost(): AjDashboardHost | null {
  return (
    (getCurrentInstance() ? inject(AJ_DASHBOARD_HOST_KEY, null) : null) ??
    activeHosts[activeHosts.length - 1] ??
    null
  );
}

/** 取宿主适配：同 getActiveAjDashboardHost，没有时抛错 */
export function useAjDashboardHost(): AjDashboardHost {
  const host = getActiveAjDashboardHost();
  if (!host) {
    throw new Error(
      'AJ 大屏运行时缺少宿主适配：请通过 AjDashboardViewer / AjDashboardDesigner 的 host 属性传入',
    );
  }
  return host;
}

import type { Directive } from 'vue';

import { getActiveAjDashboardHost } from './context';

/** 同源 checkPermi：有任一权限码时返回 true；没有宿主适配时视为无权限 */
export function checkPermi(codes: string[]): boolean {
  const host = getActiveAjDashboardHost();
  return !!host && host.hasPermission(codes);
}

/** 同源 v-hasPermi：没有权限时移除元素 */
export const vHasPermi: Directive<HTMLElement, string[]> = {
  mounted(el, binding) {
    if (!checkPermi(binding.value || [])) {
      el.remove();
    }
  },
};

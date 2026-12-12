/**
 * Global authority directive
 * Used for fine-grained control of component permissions
 * @Example v-access:role="[ROLE_NAME]" or v-access:role="ROLE_NAME"
 * @Example v-access:code="[ROLE_CODE]" or v-access:code="ROLE_CODE"
 */
import type { App, Directive, DirectiveBinding } from 'vue';

import { useAccess } from './use-access';

function isAccessible(
  el: Element,
  binding: DirectiveBinding<string | string[]>,
) {
  const { hasAccessByCodes, hasAccessByRoles } = useAccess();

  const value = binding.value;

  // 角色与权限码各自判断，不随 accessMode 切换（对齐 Vue3 v-hasRole / v-hasPermi）
  const authMethod =
    binding.arg === 'role' ? hasAccessByRoles : hasAccessByCodes;

  // 单个字符串按一项处理；空值、空串和非法值没有有效项，按无权限移除
  const values = Array.isArray(value) ? value : [value];

  if (!authMethod(values)) {
    el?.remove();
  }
}

const mounted = (el: Element, binding: DirectiveBinding<string | string[]>) => {
  isAccessible(el, binding);
};

const authDirective: Directive = {
  mounted,
  // 绑定值随后变为空或无效时同样移除，对齐 Vue3 函数式指令覆盖 mounted + updated
  updated: mounted,
};

export function registerAccessDirective(app: App) {
  app.directive('access', authDirective);
}

import { computed } from 'vue';

import { preferences, updatePreferences } from '@vben/preferences';
import { useAccessStore, useUserStore } from '@vben/stores';

/** 全部操作权限，对齐 Vue3 v-hasPermi 的 *:*:*，只认后端实际下发的权限码 */
const ALL_PERMISSION = '*:*:*';
/** 超级管理员角色，对齐 Vue3 v-hasRole / checkRole，只认后端实际下发的角色标识 */
const SUPER_ADMIN = 'super_admin';

/**
 * 取出请求里的有效项：只保留非空白的字符串，比较时仍用原字符串
 * 非数组、空数组、空串、空白串、非字符串和稀疏数组的空位都不算有效项
 */
function getValidItems(values: unknown): string[] {
  if (!Array.isArray(values)) {
    return [];
  }
  return values.filter(
    (item): item is string => typeof item === 'string' && item.trim() !== '',
  );
}

function useAccess() {
  const accessStore = useAccessStore();
  const userStore = useUserStore();
  const accessMode = computed(() => {
    return preferences.app.accessMode;
  });

  /**
   * 基于角色判断是否有权限
   * @description: Determine whether there is permission，The role is judged by the user's role
   * @param roles
   */
  function hasAccessByRoles(roles: string[]) {
    const validRoles = getValidItems(roles);
    const userRoleSet = new Set(userStore.userRoles);
    // 拥有 super_admin 角色时放行任意有效角色判断（不影响权限码判断）
    if (validRoles.length > 0 && userRoleSet.has(SUPER_ADMIN)) {
      return true;
    }
    const intersection = validRoles.filter((item) => userRoleSet.has(item));
    return intersection.length > 0;
  }

  /**
   * 基于权限码判断是否有权限
   * @description: Determine whether there is permission，The permission code is judged by the user's permission code
   * @param codes
   */
  function hasAccessByCodes(codes: string[]) {
    const validCodes = getValidItems(codes);
    const userCodesSet = new Set(accessStore.accessCodes);
    // 拥有 *:*:* 时放行任意有效权限码判断（不影响角色判断）
    if (validCodes.length > 0 && userCodesSet.has(ALL_PERMISSION)) {
      return true;
    }

    const intersection = validCodes.filter((item) => userCodesSet.has(item));
    return intersection.length > 0;
  }

  async function toggleAccessMode() {
    updatePreferences({
      app: {
        accessMode:
          preferences.app.accessMode === 'frontend' ? 'backend' : 'frontend',
      },
    });
  }

  return {
    accessMode,
    hasAccessByCodes,
    hasAccessByRoles,
    toggleAccessMode,
  };
}

export { useAccess };

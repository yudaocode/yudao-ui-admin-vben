import { computed } from 'vue';

import { preferences, updatePreferences } from '@vben/preferences';
import { useAccessStore, useUserStore } from '@vben/stores';

/** 全部操作权限，对齐 Vue3 v-hasPermi 的 *:*:*，只认后端实际下发的权限码 */
const ALL_PERMISSION = '*:*:*';
/** 超级管理员角色，对齐 Vue3 v-hasRole / checkRole，只认后端实际下发的角色标识 */
const SUPER_ADMIN = 'super_admin';

/** 是否至少请求了一个非空的权限码或角色：空数组、空白串、非字符串都不算 */
function hasValidItem(values: unknown): values is string[] {
  return (
    Array.isArray(values) &&
    values.some((item) => typeof item === 'string' && item.trim() !== '')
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
    if (!hasValidItem(roles)) {
      return false;
    }
    const userRoleSet = new Set(userStore.userRoles);
    // 拥有 super_admin 角色时放行任意角色判断（不影响权限码判断）
    if (userRoleSet.has(SUPER_ADMIN)) {
      return true;
    }
    const intersection = roles.filter((item) => userRoleSet.has(item));
    return intersection.length > 0;
  }

  /**
   * 基于权限码判断是否有权限
   * @description: Determine whether there is permission，The permission code is judged by the user's permission code
   * @param codes
   */
  function hasAccessByCodes(codes: string[]) {
    if (!hasValidItem(codes)) {
      return false;
    }
    const userCodesSet = new Set(accessStore.accessCodes);
    // 拥有 *:*:* 时放行任意权限码判断（不影响角色判断）
    if (userCodesSet.has(ALL_PERMISSION)) {
      return true;
    }
    const intersection = codes.filter((item) => userCodesSet.has(item));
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

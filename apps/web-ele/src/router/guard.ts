import type { Router } from 'vue-router';

import { LOGIN_PATH } from '@vben/constants';
import { preloadDicts, setupDictHandler } from '@vben/hooks';
import { $t } from '@vben/locales';
import { AJ_SHARE_LINK_ROUTE_NAME } from '@vben/plugins/ajreport';
import { preferences } from '@vben/preferences';
import { resetAllStores, useAccessStore, useUserStore } from '@vben/stores';
import { startProgress, stopProgress } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { getSimpleDictDataList } from '#/api/system/dict/data';
import { accessRoutes, coreRouteNames } from '#/router/routes';
import { useAuthStore } from '#/store';

import { generateAccess } from './access';

/**
 * 通用守卫配置
 * @param router
 */
function setupCommonGuard(router: Router) {
  // 记录已经加载的页面
  const loadedPaths = new Set<string>();

  router.beforeEach((to) => {
    to.meta.loaded = loadedPaths.has(to.path);

    // 页面加载进度条
    if (!to.meta.loaded && preferences.transition.progress) {
      void startProgress();
    }
    return true;
  });

  router.afterEach((to) => {
    // 记录页面是否加载,如果已经加载，后续的页面切换动画等效果不在重复执行

    loadedPaths.add(to.path);

    // 关闭页面加载进度条
    if (preferences.transition.progress) {
      void stopProgress();
    }
  });
}

/**
 * 权限访问守卫配置
 * @param router
 */
function setupAccessGuard(router: Router) {
  router.beforeEach(async (to, from) => {
    const accessStore = useAccessStore();
    const userStore = useUserStore();
    const authStore = useAuthStore();

    // 基本路由，这些路由不需要进入权限拦截
    if (coreRouteNames.includes(to.name)) {
      if (to.path === LOGIN_PATH && accessStore.accessToken) {
        return decodeURIComponent(
          (to.query?.redirect as string) ||
            userStore.userInfo?.homePath ||
            preferences.app.defaultHomePath,
        );
      }
      return true;
    }

    // AJ 报表匿名分享页：凭分享自身的访问令牌打开，与后台登录无关。无论是否有后台令牌都直接放行，
    // 不加载后台字典、用户信息和菜单，避免残留的已失效后台令牌把访客送去登录页
    if (to.name === AJ_SHARE_LINK_ROUTE_NAME) {
      return true;
    }

    // accessToken 检查
    if (!accessStore.accessToken) {
      // 明确声明忽略权限访问权限，则可以访问
      if (to.meta.ignoreAccess) {
        return true;
      }

      // 没有访问权限，跳转登录页面
      if (to.fullPath !== LOGIN_PATH) {
        return {
          path: LOGIN_PATH,
          // 如不需要，直接删除 query
          query:
            to.fullPath === preferences.app.defaultHomePath
              ? {}
              : { redirect: encodeURIComponent(to.fullPath) },
          // 携带当前跳转的页面，登录后重新跳转该页面
          replace: true,
        };
      }
      return to;
    }

    // 是否已经生成过动态路由
    if (accessStore.isAccessChecked) {
      return true;
    }

    // 加载字典数据：与用户、菜单加载并行；无缓存时在放行路由前等待，保证页面 schema 同步取到 options
    const dictLoading = preloadDicts();

    // 生成路由表
    // 当前登录用户拥有的角色标识列表
    let userInfo = userStore.userInfo;
    if (!userInfo) {
      // add by 芋艿：由于 yudao 是 fetchUserInfo 统一加载用户 + 权限信息，所以将 fetchMenuListAsync
      const message = ElMessage({
        message: `${$t('common.loadingMenu')}...`,
        type: 'info',
        duration: 0,
        plain: true,
      });
      try {
        userInfo = await authStore.fetchUserInfo();
      } finally {
        message.close();
      }
      // 用户不存在时清理登录态，重新进入守卫后按未登录处理
      if (!userInfo) {
        resetAllStores();
        return {
          ...router.resolve(to.fullPath),
          replace: true,
        };
      }
    }
    const userRoles = userStore.userRoles ?? [];

    // 生成菜单和路由
    const { accessibleMenus, accessibleRoutes } = await generateAccess({
      roles: userRoles,
      router,
      // 则会在菜单中显示，但是访问会被重定向到403
      routes: accessRoutes,
    });

    // 保存菜单信息和路由信息
    await dictLoading;
    accessStore.setAccessMenus(accessibleMenus);
    accessStore.setAccessRoutes(accessibleRoutes);
    accessStore.setIsAccessChecked(true);
    userStore.setUserRoles(userRoles);
    // 跳转登录页时 redirect 已经 encode 过一次，所以 from.query.redirect 需要 decode 一次；
    // to.fullPath 是路由编码后的地址，不能再 decode，否则会破坏 query（例如说，社交绑定回调的 code、state）
    let redirectPath =
      to.path === preferences.app.defaultHomePath
        ? userInfo?.homePath || preferences.app.defaultHomePath
        : to.fullPath;
    if (from.query.redirect != null) {
      redirectPath = decodeURIComponent(from.query.redirect as string);
    }

    return {
      ...router.resolve(redirectPath),
      replace: true,
    };
  });
}

/**
 * 项目守卫配置
 * @param router
 */
function createRouterGuard(router: Router) {
  /** 字典：注入芋道全量字典接口 */
  setupDictHandler(getSimpleDictDataList);
  /** 通用 */
  setupCommonGuard(router);
  /** 权限访问 */
  setupAccessGuard(router);
}

export { createRouterGuard };

import type { MenuRecordRaw, Recordable, UserInfo } from '@vben/types';

import type {
  AuthLoginRespVO,
  AuthRegisterReqVO,
  AuthSmsLoginReqVO,
  AuthSocialLoginReqVO,
} from '#/api';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { LOGIN_PATH } from '@vben/constants';
import { isTenantEnable, refreshDicts } from '@vben/hooks';
import { preferences } from '@vben/preferences';
import { resetAllStores, useAccessStore, useUserStore } from '@vben/stores';
import { isPositiveId, parseId } from '@vben/utils';

import { notification } from 'ant-design-vue';
import { defineStore } from 'pinia';

import {
  getAuthPermissionInfo,
  login,
  logoutApi,
  register,
  smsLogin,
  socialLogin,
} from '#/api';
import { $t } from '#/locales';

export const useAuthStore = defineStore('auth', () => {
  const accessStore = useAccessStore();
  const userStore = useUserStore();
  const router = useRouter();

  const loginLoading = ref(false);

  /**
   * 异步处理登录操作
   * Asynchronously handle the login process
   * @param type 登录类型
   * @param params 登录表单数据
   * @param onSuccess 登录成功后的回调函数
   */
  async function authLogin(
    type: 'mobile' | 'register' | 'social' | 'username',
    params: Recordable<any>,
    onSuccess?: () => Promise<void> | void,
  ) {
    if (isTenantEnable()) {
      const tenantId = parseId(params.tenantId ?? accessStore.tenantId);
      if (!isPositiveId(tenantId)) {
        accessStore.setTenantId(null);
        notification.warning({ message: '请选择有效租户' });
        return {
          userInfo: null,
        };
      }
      accessStore.setTenantId(tenantId);
    }
    // 异步处理用户登录操作并获取 accessToken
    let userInfo: null | UserInfo = null;
    try {
      let loginResult: AuthLoginRespVO;
      loginLoading.value = true;
      switch (type) {
        case 'mobile': {
          loginResult = await smsLogin(params as AuthSmsLoginReqVO);
          break;
        }
        case 'register': {
          loginResult = await register(params as AuthRegisterReqVO);
          break;
        }
        case 'social': {
          loginResult = await socialLogin(params as AuthSocialLoginReqVO);
          break;
        }
        default: {
          loginResult = await login(params);
        }
      }
      const { accessToken, refreshToken } = loginResult;

      // 如果成功获取到 accessToken
      if (accessToken) {
        accessStore.setAccessToken(accessToken);
        accessStore.setRefreshToken(refreshToken);
        // 新登录身份：废弃旧字典缓存与进行中的请求，重新加载（失败不影响登录）
        void refreshDicts();

        // 获取用户信息并存储到 userStore、accessStore 中
        // TODO @芋艿：清理掉 accessCodes 相关的逻辑
        // const [fetchUserInfoResult, accessCodes] = await Promise.all([
        //   fetchUserInfo(),
        //   // getAccessCodesApi(),
        // ]);
        userInfo = await fetchUserInfo();
        // 用户不存在时清理令牌，停留在当前登录界面
        if (!userInfo) {
          accessStore.setAccessToken(null);
          accessStore.setRefreshToken(null);
          notification.warning({ message: '登录用户不存在' });
          return {
            userInfo: null,
          };
        }

        if (accessStore.loginExpired) {
          accessStore.setLoginExpired(false);
        } else {
          // oxlint-disable-next-line no-unused-expressions
          onSuccess
            ? await onSuccess?.()
            : await router.push(
                userInfo.homePath || preferences.app.defaultHomePath,
              );
        }

        if (userInfo?.nickname) {
          notification.success({
            description: `${$t('authentication.loginSuccessDesc')}:${userInfo?.nickname}`,
            duration: 3,
            message: $t('authentication.loginSuccess'),
          });
        }
      }
    } finally {
      loginLoading.value = false;
    }

    return {
      userInfo,
    };
  }

  async function logout(redirect: boolean = true) {
    try {
      const accessToken = accessStore.accessToken as string;
      if (accessToken) {
        await logoutApi(accessToken);
      }
    } catch {
      // 不做任何处理
    }
    resetAllStores();
    accessStore.setLoginExpired(false);

    // 已经在登录页时不能再带 redirect：此时 currentRoute.fullPath 就是登录页本身，
    // 再编码一层会得到「登录页?redirect=编码后的登录页」，下一次又在这个基础上再包一层，
    // 反复登出会让 URL 逐跳变长，且没有上限。
    // On the login page the current route is the login page itself, so carrying it as
    // `redirect` would nest one more encoded layer on every repeat.
    const currentRoute = router.currentRoute.value;
    const alreadyOnLogin = currentRoute.path === LOGIN_PATH;

    // 回登录页带上当前路由地址
    await router.replace({
      path: LOGIN_PATH,
      query:
        redirect && !alreadyOnLogin
          ? { redirect: encodeURIComponent(currentRoute.fullPath) }
          : {},
    });
  }

  /** 加载登录用户的信息和权限，用户不存在时返回 null */
  async function fetchUserInfo() {
    // 加载
    const authPermissionInfo = await getAuthPermissionInfo();
    if (!authPermissionInfo) {
      return null;
    }
    // userStore
    const { user } = authPermissionInfo;
    const userInfo: UserInfo = {
      ...user,
      homePath: '', // 后端不返回，留空时使用默认首页
      userId: String(user.id),
    };
    userStore.setUserInfo(userInfo);
    userStore.setUserRoles(authPermissionInfo.roles);
    // accessStore：菜单在生成路由时再转换
    accessStore.setAccessMenus(authPermissionInfo.menus as MenuRecordRaw[]);
    accessStore.setAccessCodes(authPermissionInfo.permissions);
    return userInfo;
  }

  function $reset() {
    loginLoading.value = false;
  }

  return {
    $reset,
    authLogin,
    fetchUserInfo,
    loginLoading,
    logout,
  };
});

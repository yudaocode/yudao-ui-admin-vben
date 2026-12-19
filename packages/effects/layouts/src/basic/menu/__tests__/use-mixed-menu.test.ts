import type { App } from 'vue';

import type { MenuRecordRaw } from '@vben/types';

import { createApp, nextTick, reactive } from 'vue';

import { preferences } from '@vben/preferences';

import { describe, expect, it, vi } from 'vitest';

import { useMixedMenu } from '../use-mixed-menu';

vi.mock('@vben/preferences', async () => {
  const { ref } = await import('vue');
  return {
    preferences: {
      navigation: { split: true },
      sidebar: { autoActivateChild: false, enable: true },
      widget: { sidebarToggle: true },
    },
    usePreferences: () => ({
      isHeaderMixedNav: ref(false),
      isMixedNav: ref(true),
      isMobile: ref(false),
    }),
  };
});

const routeHolder = vi.hoisted(() => ({
  current: { meta: {}, path: '/' },
}));

vi.mock('vue-router', () => ({
  useRoute: () => routeHolder.current,
}));

const storeHolder = vi.hoisted(() => ({
  accessMenus: [] as MenuRecordRaw[],
}));

vi.mock('@vben/stores', () => ({
  useAccessStore: () => storeHolder,
}));

const navigation = vi.hoisted(() => vi.fn());

vi.mock('../use-navigation', () => ({
  useNavigation: () => ({
    navigation,
    willOpenedByWindow: () => false,
  }),
}));

// 与 generateMenus 的产物一致：一级菜单没有 parents，只有子菜单带 parent/parents。
function createMenus(): MenuRecordRaw[] {
  return [
    {
      name: '系统管理',
      path: '/system',
      children: [
        {
          name: '用户管理',
          path: '/system/user',
          parent: '/system',
          parents: ['/system'],
          children: [],
        },
      ],
    },
  ];
}

let activeApp: App | undefined;

function setRoute(path: string, meta: Record<string, unknown> = {}) {
  routeHolder.current = reactive({ meta, path });
}

function mountMixedMenu() {
  const holder: { api?: ReturnType<typeof useMixedMenu> } = {};
  const host = document.createElement('div');
  document.body.append(host);
  activeApp = createApp({
    setup() {
      holder.api = useMixedMenu();
      return () => null;
    },
  });
  activeApp.mount(host);
  if (!holder.api) {
    throw new Error('useMixedMenu was not mounted');
  }
  return holder.api;
}

function cleanup() {
  activeApp?.unmount();
  activeApp = undefined;
  document.body.innerHTML = '';
  navigation.mockClear();
  routeHolder.current.path = '/';
  routeHolder.current.meta = {};
}

describe('useMixedMenu', () => {
  it('在非菜单页面（如用户下拉里的 /profile）保留当前侧边菜单', async () => {
    try {
      storeHolder.accessMenus = createMenus();
      setRoute('/system/user');
      const api = mountMixedMenu();

      await nextTick();
      expect(api.sidebarVisible.value).toBe(true);
      expect(api.sidebarMenus.value).toHaveLength(1);
      expect(api.headerActive.value).toBe('/system');

      // 侧边栏消失的真实用户路径：从用户下拉进入内置的 /profile（hideInMenu）。
      routeHolder.current.path = '/profile';
      await nextTick();

      expect(api.sidebarVisible.value).toBe(true);
      expect(api.sidebarMenus.value).toHaveLength(1);
      expect(api.headerActive.value).toBe('/system');
    } finally {
      cleanup();
    }
  });

  it('仍然能切换到另一个一级菜单的侧边菜单', async () => {
    try {
      storeHolder.accessMenus = [
        ...createMenus(),
        {
          name: '演示',
          path: '/demos',
          children: [
            {
              name: '示例',
              path: '/demos/example',
              parent: '/demos',
              parents: ['/demos'],
              children: [],
            },
          ],
        },
      ];
      setRoute('/system/user');
      const api = mountMixedMenu();
      await nextTick();

      routeHolder.current.path = '/demos/example';
      await nextTick();

      expect(api.headerActive.value).toBe('/demos');
      expect(api.sidebarMenus.value[0]?.path).toBe('/demos/example');
    } finally {
      cleanup();
    }
  });

  it('当前路由声明 hideSidebar 时隐藏侧边栏，顶栏改用完整菜单', async () => {
    try {
      storeHolder.accessMenus = createMenus();
      setRoute('/system/user');
      const api = mountMixedMenu();
      await nextTick();
      expect(api.sidebarVisible.value).toBe(true);
      expect(api.hideSidebar.value).toBe(false);
      expect(api.headerToggleSidebar.value).toBe(true);

      // 就地改 meta，模拟导航到声明 hideSidebar 的路由。
      routeHolder.current.meta = { hideSidebar: true };
      await nextTick();

      expect(api.hideSidebar.value).toBe(true);
      expect(api.sidebarVisible.value).toBe(false);
      // 侧边栏不存在时顶栏的折叠按钮也没有意义
      expect(api.headerToggleSidebar.value).toBe(false);
      // 分栏子项无处展示，顶栏改用完整菜单树，可直接进入子菜单
      expect(api.headerActive.value).toBe('/system/user');
      expect(api.headerMenus.value[0]?.children?.[0]?.path).toBe(
        '/system/user',
      );
      api.handleMenuSelect('/system/user', 'horizontal');
      expect(navigation).toHaveBeenCalledWith('/system/user');
    } finally {
      cleanup();
    }
  });

  it('离开声明 hideSidebar 的路由后侧边栏恢复', async () => {
    try {
      storeHolder.accessMenus = createMenus();
      setRoute('/system/user', { hideSidebar: true });
      const api = mountMixedMenu();
      await nextTick();
      expect(api.sidebarVisible.value).toBe(false);

      routeHolder.current.meta = {};
      await nextTick();

      expect(api.sidebarVisible.value).toBe(true);
      expect(api.sidebarMenus.value).toHaveLength(1);
      // 顶栏恢复分栏，只展示一级菜单
      expect(api.headerActive.value).toBe('/system');
      expect(api.headerMenus.value[0]?.children).toEqual([]);
    } finally {
      cleanup();
    }
  });

  it('开启 autoActivateChild 时隐藏侧边栏仍保留可直接进入的一级菜单', async () => {
    try {
      preferences.sidebar.autoActivateChild = true;
      storeHolder.accessMenus = createMenus();
      setRoute('/directory/quiet', { hideSidebar: true });
      const api = mountMixedMenu();
      await nextTick();

      // 一级菜单仍是链接（可 Tab 聚焦），选中后直接进入默认子页
      expect(api.headerMenus.value[0]?.children).toEqual([]);
      api.handleMenuSelect('/system', 'horizontal');
      expect(navigation).toHaveBeenCalledWith('/system');
    } finally {
      preferences.sidebar.autoActivateChild = false;
      cleanup();
    }
  });
});

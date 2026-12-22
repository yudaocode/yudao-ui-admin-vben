import type {
  RouteLocationNormalized,
  RouteRecordNormalized,
} from 'vue-router';

import { defineAsyncComponent } from 'vue';

const modules = import.meta.glob('../views/**/*.{vue,tsx}');

/**
 * 注册一个异步组件
 * @param componentPath 例:/bpm/oa/leave/detail
 */
export function registerComponent(componentPath: string) {
  // 先精确匹配完整路径，避免 /oa/leave/index 误命中 /bpm/oa/leave/index
  const normalizedPath = componentPath.replace(/^\/+/, '');
  const key =
    [
      `../views/${normalizedPath}`,
      `../views/${normalizedPath}.vue`,
      `../views/${normalizedPath}.tsx`,
      // 兼容省略 index 的页面目录
      `../views/${normalizedPath.replace(/\.vue$/, '')}/index.vue`,
    ].find((item) => item in modules) ??
    Object.keys(modules).find((item) => item.includes(componentPath));
  // 使用异步组件的方式来动态加载组件
  return key ? defineAsyncComponent(modules[key] as any) : undefined;
}

/** 获取去掉 matched 的原始路由 */
export const getRawRoute = (
  route: RouteLocationNormalized,
): RouteLocationNormalized => {
  if (!route) {
    return route;
  }
  const { matched, ...opt } = route;
  return {
    ...opt,
    matched: (matched
      ? matched.map((item) => ({
          meta: item.meta,
          name: item.name,
          path: item.path,
        }))
      : undefined) as RouteRecordNormalized[],
  };
};

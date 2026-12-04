import { useAjDashboardHost } from './context';

/**
 * 代替源工程的 vue-router：运行时只读当前页面的 query（取数并入 URL 参数、reportCode 兜底、适配方式），
 * 由宿主的 getRouteQuery 提供；设计器的预览地址由宿主的 resolveViewerHref 生成。
 * 运行时不依赖 vue-router，也不改宿主路由。
 */

type LocationQueryValue = null | string;
/** 同 vue-router 的 LocationQuery */
export type LocationQuery = Record<
  string,
  LocationQueryValue | LocationQueryValue[]
>;

/** 同源 useRoute() 的用法：route.query 每次读取都取宿主的当前 query（响应式） */
export function useRoute(): { readonly query: LocationQuery } {
  const host = useAjDashboardHost();
  return {
    get query() {
      return (host.getRouteQuery() || {}) as LocationQuery;
    },
  };
}

/** 同源 useRouter().resolve 的用法：只支持设计器预览用到的「查看器地址」 */
export function useRouter() {
  const host = useAjDashboardHost();
  return {
    resolve(to: { path?: string; query: Record<string, string> }) {
      if (!host.resolveViewerHref) {
        throw new Error('宿主未提供 resolveViewerHref，无法打开大屏预览');
      }
      return { href: host.resolveViewerHref(to.query) };
    },
  };
}

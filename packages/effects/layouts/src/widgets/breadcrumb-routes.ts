import type { RouteLocationNormalizedLoaded } from 'vue-router';

type MatchedRoutes = RouteLocationNormalizedLoaded['matched'];

interface BreadcrumbRoute {
  matched: MatchedRoutes;
  meta: RouteLocationNormalizedLoaded['meta'];
}

type BreadcrumbRouteResolver = (path: string) => { matched: MatchedRoutes };

/**
 * 解析用于渲染当前面包屑的路由匹配记录。
 */
export function resolveBreadcrumbMatches(
  route: BreadcrumbRoute,
  resolveRoute: BreadcrumbRouteResolver,
): MatchedRoutes {
  const { activePath, breadcrumbUseActivePath } = route.meta;

  if (!breadcrumbUseActivePath || !activePath) {
    return route.matched;
  }

  const activeMatches = resolveRoute(activePath).matched;
  if (activeMatches.length === 0) {
    return route.matched;
  }

  const seen = new Set(activeMatches.map((match) => match.name ?? match));
  const currentMatches = route.matched.filter((match) => {
    const key = match.name ?? match;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });

  return [...activeMatches, ...currentMatches];
}

/**
 * 判断面包屑匹配记录是否可导航：既没有 redirect 也没有路由组件的目录记录，跳转后只会得到空白页。
 */
export function isBreadcrumbMatchNavigable(
  match: Pick<MatchedRoutes[number], 'components' | 'redirect'>,
): boolean {
  return (
    !!match.redirect || Object.values(match.components ?? {}).some(Boolean)
  );
}

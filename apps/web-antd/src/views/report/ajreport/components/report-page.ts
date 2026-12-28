import type { AjReportPage } from '@vben/plugins/ajreport';

import { useRouter } from 'vue-router';

import {
  getReportPagePath,
  getReportPageRouteName,
} from '@vben/plugins/ajreport';
import { openWindow } from '@vben/utils';

/**
 * 预览、设计页面的入口（新窗口打开）。
 * 只在该页面的路由已注册（已迁移）时显示入口，不发布打不开的按钮
 */
export function useReportPage() {
  const router = useRouter();

  /** 该类型的预览、设计页面是否已提供 */
  function hasReportPage(reportType: string | undefined, page: AjReportPage) {
    return router.hasRoute(getReportPageRouteName(reportType, page));
  }

  /** 在新窗口打开预览、设计页面 */
  function openReportPage(
    reportType: string | undefined,
    page: AjReportPage,
    query: Record<string, number | string | undefined>,
  ) {
    const route = router.resolve({
      path: getReportPagePath(reportType, page),
      query,
    });
    openWindow(route.href);
  }

  return {
    hasReportPage,
    openReportPage,
  };
}

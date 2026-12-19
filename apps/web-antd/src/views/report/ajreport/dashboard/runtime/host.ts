import type { AjDashboardHost } from '@vben/plugins/ajreport/dashboard';

import { useRoute, useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { AJ_REPORT_TYPE, getReportPagePath } from '@vben/plugins/ajreport';
import { AjDashboardJsonEditor } from '@vben/plugins/ajreport/dashboard';
import { useAccessStore } from '@vben/stores';

import { getFilePage } from '#/api/infra/file';
import {
  designDashboard,
  exportDashboard,
  getDashboardData,
  getDashboardDataPage,
  getDashboardDesign,
  importDashboard,
} from '#/api/report/ajreport/dashboard';
import {
  getDataSetByCode,
  getSimpleDataSetList,
} from '#/api/report/ajreport/data-set';
import { shareAccessApi } from '#/api/report/ajreport/share/access';
import { useUpload } from '#/components/upload/use-upload';

import { dashboardMessage, dashboardUi } from './ui';

/**
 * 上传设计器图片（图片库、背景图等），返回文件地址。
 * waitForFileRecord 时前端直连上传会等文件登记完成再返回，图片库上传后马上刷新列表才能看到新文件
 */
async function uploadDashboardFile(
  file: File,
  options?: { waitForFileRecord?: boolean },
): Promise<string> {
  const url = await useUpload(undefined, options).httpRequest(file);
  return url;
}

/**
 * 大屏查看器、设计器的宿主适配（见 @vben/plugins/ajreport/dashboard 的 AjDashboardHost）：
 * 接口走应用的 requestClient（登录令牌、租户、错误提示）；匿名分享走 shareAccessApi（不带后台登录信息）；
 * 权限按后台权限码；路由 query、预览地址按当前路由。
 * 提示、确认框和大屏里的交互控件、详情弹窗、通知、图片预览用 ant-design-vue（./ui.ts）；
 * 设计器界面只由设计器页面加上（../designer/ui.ts），查看器、匿名分享不加载
 */
export function useDashboardHost(): AjDashboardHost {
  const route = useRoute();
  const router = useRouter();
  const { hasAccessByCodes } = useAccess();
  const accessStore = useAccessStore();

  return {
    api: {
      getDashboardDesign,
      getDashboardData,
      getDashboardDataPage,
      designDashboard,
      exportDashboard,
      importDashboard,
      getSimpleDataSetList,
      getDataSetByCode,
      getFilePage,
      uploadFile: uploadDashboardFile,
    },
    // 同一登录身份的相同取数才合并在途请求（同源 getDataAccessScope 的管理端分支）
    getAccessScope: () => [
      accessStore.accessToken,
      accessStore.tenantId,
      accessStore.visitTenantId,
    ],
    getRouteQuery: () => route.query,
    hasPermission: (codes) => hasAccessByCodes(codes),
    jsonEditor: AjDashboardJsonEditor,
    message: dashboardMessage,
    resolveViewerHref: (query) =>
      router.resolve({
        path: getReportPagePath(AJ_REPORT_TYPE.DASHBOARD, 'viewer'),
        query,
      }).href,
    shareApi: shareAccessApi,
    ui: dashboardUi,
  };
}

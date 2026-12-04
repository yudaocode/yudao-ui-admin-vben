import type { RouteRecordRaw } from 'vue-router';

/**
 * AJ 报表、大屏的查看器、设计器：从列表的「预览」「设计」在新窗口打开，整屏、不带后台布局，需要登录。
 * 路径、路由名与 Vue3 管理后台一致（见 @vben/plugins/ajreport 的 getReportPagePath、getReportPageRouteName）；
 * 页面内按报表、大屏权限（查询或设计）判断能否查看。各页面体积大，按路由懒加载；
 * 列表只为已注册的路由显示对应按钮，未迁移的页面不注册、不出现入口。
 */
const meta = {
  hideInMenu: true,
  hideInTab: true,
  noBasicLayout: true,
};

const routes: RouteRecordRaw[] = [
  {
    path: '/report/aj/document/excel/viewer',
    name: 'ReportAjExcelViewer',
    component: () =>
      import('#/views/report/ajreport/document/excel/viewer/index.vue'),
    meta: { ...meta, title: 'Excel 报表预览' },
  },
  {
    path: '/report/aj/document/excel/designer',
    name: 'ReportAjExcelDesigner',
    component: () =>
      import('#/views/report/ajreport/document/excel/designer/index.vue'),
    meta: { ...meta, title: 'Excel 报表设计器' },
  },
  {
    path: '/report/aj/document/word/viewer',
    name: 'ReportAjWordViewer',
    component: () =>
      import('#/views/report/ajreport/document/word/viewer/index.vue'),
    meta: { ...meta, title: 'Word 报表预览' },
  },
  {
    path: '/report/aj/document/word/designer',
    name: 'ReportAjWordDesigner',
    component: () =>
      import('#/views/report/ajreport/document/word/designer/index.vue'),
    meta: { ...meta, title: 'Word 报表设计器' },
  },
  {
    path: '/report/aj/document/pdf/viewer',
    name: 'ReportAjPdfViewer',
    component: () =>
      import('#/views/report/ajreport/document/pdf/viewer/index.vue'),
    meta: { ...meta, title: 'PDF 报表预览' },
  },
  {
    path: '/report/aj/document/pdf/designer',
    name: 'ReportAjPdfDesigner',
    component: () =>
      import('#/views/report/ajreport/document/pdf/designer/index.vue'),
    meta: { ...meta, title: 'PDF 报表设计器' },
  },
  {
    path: '/report/aj/print/viewer',
    name: 'ReportAjPrintViewer',
    component: () => import('#/views/report/ajreport/print/viewer/index.vue'),
    meta: { ...meta, title: '打印模板预览' },
  },
  {
    path: '/report/aj/print/designer',
    name: 'ReportAjPrintDesigner',
    component: () => import('#/views/report/ajreport/print/designer/index.vue'),
    meta: { ...meta, title: '打印模板设计器' },
  },
  {
    path: '/report/aj/dashboard/viewer',
    name: 'ReportAjDashboardViewer',
    component: () =>
      import('#/views/report/ajreport/dashboard/viewer/index.vue'),
    meta: { ...meta, title: '大屏预览' },
  },
  {
    path: '/report/aj/dashboard/designer',
    name: 'ReportAjDashboardDesigner',
    component: () =>
      import('#/views/report/ajreport/dashboard/designer/index.vue'),
    meta: { ...meta, title: '大屏设计器' },
  },
];

export default routes;

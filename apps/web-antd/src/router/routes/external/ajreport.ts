import type { RouteRecordRaw } from 'vue-router';

import { AJ_SHARE_LINK_ROUTE_NAME } from '@vben/plugins/ajreport';

/** AJ 报表匿名分享页：不含布局、免登录访问；路由守卫对它直接放行，不加载后台用户信息和菜单 */
const routes: RouteRecordRaw[] = [
  {
    path: '/report/aj/share-link/:shareCode',
    name: AJ_SHARE_LINK_ROUTE_NAME,
    component: () => import('#/views/report/ajreport/share/link/index.vue'),
    meta: {
      title: '报表分享',
      hideInMenu: true,
      ignoreAccess: true,
    },
  },
];

export default routes;

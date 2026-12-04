import { useAppConfig } from '@vben/hooks';
import { createAjShareAccessApi } from '@vben/plugins/ajreport';

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants';

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);

/**
 * 匿名分享接口（/report/aj/share-access/*）：不经过宿主的请求拦截器，
 * 不带登录令牌和租户头，遇到 401 不弹重新登录、不跳登录页；令牌放在请求头 Aj-Share-Token 里
 */
export const shareAccessApi = createAjShareAccessApi({
  baseURL: apiURL,
  timeout: AJ_DATA_REQUEST_TIMEOUT,
});

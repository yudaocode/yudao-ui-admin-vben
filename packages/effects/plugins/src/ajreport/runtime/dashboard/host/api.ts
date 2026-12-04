/**
 * 设计器用到的源工程接口（@/api/report/ajreport/dashboard、dataset，@/api/infra/file），改为调用宿主适配 host.api。
 * 函数名、参数、返回值与源一致，调用处按原来的 `import * as XxxApi` 写法使用；
 * 宿主没有提供对应接口时 reject（调用处按接口失败处理）。
 */
import type { AjDashboardHostApi } from './types';

import { getActiveAjDashboardHost } from './context';

export type * from './types';

function api<K extends keyof AjDashboardHostApi>(
  name: K,
): NonNullable<AjDashboardHostApi[K]> {
  const fn = getActiveAjDashboardHost()?.api[name];
  if (!fn) {
    throw new Error(`宿主未提供接口 host.api.${name}`);
  }
  return fn;
}

// ---------- 大屏 ----------
export const getDashboardDesign: AjDashboardHostApi['getDashboardDesign'] =
  async (reportCode) => api('getDashboardDesign')(reportCode);

export const designDashboard: NonNullable<
  AjDashboardHostApi['designDashboard']
> = async (data) => api('designDashboard')(data);

export const exportDashboard: NonNullable<
  AjDashboardHostApi['exportDashboard']
> = async (params) => api('exportDashboard')(params);

export const importDashboard: NonNullable<
  AjDashboardHostApi['importDashboard']
> = async (reportCode, file) => api('importDashboard')(reportCode, file);

// ---------- 数据集 ----------
export const getSimpleDataSetList: NonNullable<
  AjDashboardHostApi['getSimpleDataSetList']
> = async () => api('getSimpleDataSetList')();

export const getDataSetByCode: NonNullable<
  AjDashboardHostApi['getDataSetByCode']
> = async (setCode) => api('getDataSetByCode')(setCode);

// ---------- 文件 ----------
export const getFilePage: NonNullable<
  AjDashboardHostApi['getFilePage']
> = async (params) => api('getFilePage')(params);

import type {
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO,
  AjDashboardDesignRespVO,
  AjDashboardGetDataReqVO,
} from '@vben/plugins/ajreport';
import type { PageResult } from '@vben/request';

import type {
  AjReportCopyReqVO,
  AjReportPageReqVO,
  AjReportRespVO,
  AjReportSaveReqVO,
} from '../report';

import { requestClient } from '#/api/request';

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants';

/** 大屏设计内容（AjDashboardContentVO）：保存请求的 content、详情的 content 都是它的 JSON 串，后端原样存取；大屏设计详情（AjDashboardDesignRespVO）读设计、后台预览、匿名分享共用 */
export type {
  AjDashboardContentVO,
  AjDashboardDesignRespVO,
  AjDashboardGetDataReqVO,
} from '@vben/plugins/ajreport';

/** 大屏保存设计 Request VO */
export interface AjDashboardDesignReqVO {
  reportId: number; // 取自设计详情
  reportCode: string; // 报表编码
  version: number; // 取自设计详情或上次保存的返回值
  content: string; // 设计内容 JSON 串（AjDashboardContentVO），由设计器生成
}

/** 查询大屏分页 */
export function getDashboardPage(params: AjReportPageReqVO) {
  return requestClient.get<PageResult<AjReportRespVO>>(
    '/report/aj/dashboard/page',
    { params },
  );
}

/** 查询大屏：基本信息、可见范围，不含设计内容 */
export function getDashboard(id: number) {
  return requestClient.get<AjReportRespVO | null>('/report/aj/dashboard/get', {
    params: { id },
  });
}

/** 新增大屏 */
export function createDashboard(data: AjReportSaveReqVO) {
  return requestClient.post<number>('/report/aj/dashboard/create', data);
}

/** 更新大屏：必须带 version */
export function updateDashboard(data: AjReportSaveReqVO) {
  return requestClient.put<boolean>('/report/aj/dashboard/update', data);
}

/** 删除大屏，同时撤销分享 */
export function deleteDashboard(id: number) {
  return requestClient.delete<boolean>(`/report/aj/dashboard/delete?id=${id}`);
}

/** 复制大屏：分享不复制 */
export function copyDashboard(data: AjReportCopyReqVO) {
  return requestClient.post<number>('/report/aj/dashboard/copy', data);
}

/** 查询大屏设计内容 */
export function getDashboardDesign(reportCode: string) {
  return requestClient.get<AjDashboardDesignRespVO>(
    '/report/aj/dashboard/get-design',
    { params: { reportCode } },
  );
}

/** 保存大屏设计：返回新的版本号 */
export function designDashboard(data: AjDashboardDesignReqVO) {
  return requestClient.put<number>('/report/aj/dashboard/design', data);
}

/** 查询大屏单个图层的数据 */
export function getDashboardData(data: AjDashboardGetDataReqVO) {
  return requestClient.post<AjDashboardDataRespVO>(
    '/report/aj/dashboard/get-data',
    data,
    { timeout: AJ_DATA_REQUEST_TIMEOUT },
  );
}

/** 查询大屏表格组件的数据分页：contextData 带 pageNo、pageSize */
export function getDashboardDataPage(data: AjDashboardGetDataReqVO) {
  return requestClient.post<AjDashboardDataPageRespVO>(
    '/report/aj/dashboard/get-data-page',
    data,
    { timeout: AJ_DATA_REQUEST_TIMEOUT },
  );
}

/** 导出大屏 ZIP */
export function exportDashboard(params: {
  reportCode: string;
  showDataSet: number;
}) {
  return requestClient.download('/report/aj/dashboard/export', {
    params,
  });
}

/** 导入大屏 ZIP */
export function importDashboard(reportCode: string, file: Blob | File) {
  return requestClient.upload('/report/aj/dashboard/import', {
    reportCode,
    file,
  });
}

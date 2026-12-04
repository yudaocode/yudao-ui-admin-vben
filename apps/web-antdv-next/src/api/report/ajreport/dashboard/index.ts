import type {
  AjDashboardContentVO,
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO,
  AjDashboardDesignRespVO,
  AjDashboardGetDataReqVO,
} from '@vben/plugins/ajreport';
import type { PageResult } from '@vben/request';

import type { ReportAjReportApi } from '../report';

import { requestClient } from '#/api/request';

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants';

export namespace ReportAjDashboardApi {
  /** 大屏设计内容：保存请求的 content、详情的 content 都是它的 JSON 串，后端原样存取 */
  export type DashboardContent = AjDashboardContentVO;

  /** 大屏设计详情（读设计、后台预览、匿名分享共用） */
  export type DashboardDesign = AjDashboardDesignRespVO;

  /** 保存大屏设计请求 */
  export interface DashboardDesignReq {
    reportId: number; // 取自设计详情
    reportCode: string;
    version: number; // 取自设计详情或上次保存的返回值
    content: string; // 设计内容 JSON 串，由设计器生成，后端原样保存
  }

  /** 组件取数请求 */
  export type DashboardGetDataReq = AjDashboardGetDataReqVO;
}

/** 查询大屏分页 */
export function getDashboardPage(params: ReportAjReportApi.ReportPageReq) {
  return requestClient.get<PageResult<ReportAjReportApi.Report>>(
    '/report/aj/dashboard/page',
    { params },
  );
}

/** 查询大屏详情：基本信息、可见范围，不含设计内容 */
export function getDashboard(id: number) {
  return requestClient.get<ReportAjReportApi.Report>(
    '/report/aj/dashboard/get',
    { params: { id } },
  );
}

/** 新增大屏 */
export function createDashboard(data: ReportAjReportApi.Report) {
  return requestClient.post<number>('/report/aj/dashboard/create', data);
}

/** 修改大屏：必须带 version */
export function updateDashboard(data: ReportAjReportApi.Report) {
  return requestClient.put<boolean>('/report/aj/dashboard/update', data);
}

/** 删除大屏，同时撤销分享 */
export function deleteDashboard(id: number) {
  return requestClient.delete<boolean>(`/report/aj/dashboard/delete?id=${id}`);
}

/** 复制大屏：分享不复制 */
export function copyDashboard(data: ReportAjReportApi.ReportCopyReq) {
  return requestClient.post<number>('/report/aj/dashboard/copy', data);
}

/** 查询大屏设计内容 */
export function getDashboardDesign(reportCode: string) {
  return requestClient.get<ReportAjDashboardApi.DashboardDesign>(
    '/report/aj/dashboard/get-design',
    { params: { reportCode } },
  );
}

/** 保存大屏设计：返回新的版本号 */
export function designDashboard(data: ReportAjDashboardApi.DashboardDesignReq) {
  return requestClient.put<number>('/report/aj/dashboard/design', data);
}

/** 组件取数 */
export function getDashboardData(data: AjDashboardGetDataReqVO) {
  return requestClient.post<AjDashboardDataRespVO>(
    '/report/aj/dashboard/get-data',
    data,
    { timeout: AJ_DATA_REQUEST_TIMEOUT },
  );
}

/** 表格分页取数：contextData 带 pageNo、pageSize */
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

import type { PageResult } from '@vben/request';

import type { ReportAjReportApi } from '../report';

import { requestClient } from '#/api/request';

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants';

export namespace ReportAjPrintApi {
  /** 打印模板 */
  export interface Print {
    id?: number; // 编号
    code: string; // 模板编码：同租户唯一，创建后不可改
    name: string; // 模板名称
    content?: string; // 模板内容 JSON：paper 纸张、template HiPrint 模板
    setCode?: string; // 关联的数据集编码：只在保存设计时修改
    remark?: string; // 备注
    version?: number; // 版本号（乐观锁）
    createTime?: Date; // 创建时间
    updateTime?: Date; // 更新时间
  }

  /** 保存打印模板设计请求 */
  export interface PrintDesignReq {
    id: number; // 编号
    content: string; // 模板内容 JSON
    setCode?: string; // 关联的数据集编码：不传沿用原关联，传空串解除关联
    version: number; // 版本号：取自详情或上次保存设计的返回值
  }

  /** 复制打印模板请求 */
  export interface PrintCopyReq {
    id: number; // 源模板编号
    code: string; // 新模板编码
    name: string; // 新模板名称
  }

  /** 打印模板取数请求 */
  export interface PrintDataReq {
    id: number; // 模板编号
    version: number; // 打开时的版本号：模板已被修改时拒绝，提示重新打开
    setParam?: string; // 查询参数 JSON：{ 数据集编码: { 参数名: 值 } }
  }

  /** 模板关联的数据集（只含打印用到的字段，完整定义见数据集模块） */
  export interface PrintDataSet {
    code: string;
    name: string;
    description?: string;
    type: string;
    sampleFields?: string[];
    dataSetParams?: {
      description?: string;
      name: string;
      required?: boolean;
      sampleValue?: string;
      type?: string;
    }[];
  }
}

/** 查询打印模板分页：与大屏、文档共用列表的查询条件、返回字段；备注在 description */
export function getPrintPage(params: ReportAjReportApi.ReportPageReq) {
  return requestClient.get<PageResult<ReportAjReportApi.Report>>(
    '/report/aj/print/page',
    { params },
  );
}

/** 查询打印模板详情 */
export function getPrint(id: number) {
  return requestClient.get<ReportAjPrintApi.Print>('/report/aj/print/get', {
    params: { id },
  });
}

/** 按编码查询打印模板 */
export function getPrintByCode(code: string, signal?: AbortSignal) {
  return requestClient.get<ReportAjPrintApi.Print>(
    '/report/aj/print/get-by-code',
    { params: { code }, signal },
  );
}

/** 新增打印模板 */
export function createPrint(data: ReportAjPrintApi.Print) {
  return requestClient.post<number>('/report/aj/print/create', data);
}

/** 修改打印模板：只改名称、备注，必须带 version */
export function updatePrint(data: ReportAjPrintApi.Print) {
  return requestClient.put<boolean>('/report/aj/print/update', data);
}

/** 保存打印模板设计：返回新的版本号 */
export function designPrint(data: ReportAjPrintApi.PrintDesignReq) {
  return requestClient.put<number>('/report/aj/print/design', data);
}

/** 删除打印模板 */
export function deletePrint(id: number) {
  return requestClient.delete<boolean>('/report/aj/print/delete', {
    params: { id },
  });
}

/** 复制打印模板 */
export function copyPrint(data: ReportAjPrintApi.PrintCopyReq) {
  return requestClient.post<number>('/report/aj/print/copy', data);
}

/** 获得模板关联的数据集：未关联或数据集已删除时为空 */
export function getPrintDataSet(id: number) {
  return requestClient.get<null | ReportAjPrintApi.PrintDataSet>(
    '/report/aj/print/get-data-set',
    { params: { id } },
  );
}

/** 按模板关联的数据集取数 */
export function getPrintData(data: ReportAjPrintApi.PrintDataReq) {
  return requestClient.post<Record<string, any>[]>(
    '/report/aj/print/data',
    data,
    { timeout: AJ_DATA_REQUEST_TIMEOUT },
  );
}

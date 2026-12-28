import type { PageResult } from '@vben/request';

import type { AjDataSetCodeRespVO } from '../data-set';
import type { AjReportPageReqVO, AjReportRespVO } from '../report';

import { requestClient } from '#/api/request';

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants';

/** 打印模板 Response VO */
export interface AjPrintRespVO {
  id: number; // 编号
  code: string; // 模板编码：同租户唯一，创建后不可改
  name: string; // 模板名称
  content?: string; // 模板内容 JSON：paper 纸张、template HiPrint 模板；分页列表不返回
  setCode?: string; // 关联的数据集编码：只在保存设计时修改
  remark?: string; // 备注
  version?: number; // 版本号
  createTime?: Date; // 创建时间
  updateTime?: Date; // 更新时间
}

/** 打印模板新增/修改 Request VO */
export interface AjPrintSaveReqVO {
  id?: number; // 编号
  code: string; // 模板编码：同租户唯一，创建后不可改
  name: string; // 模板名称
  content?: string; // 模板内容 JSON：paper 纸张、template HiPrint 模板；新增时必填，修改时不使用
  setCode?: string; // 关联的数据集编码：新增时为空不关联；修改时不使用
  remark?: string; // 备注
  version?: number; // 版本号，修改时必填，取自详情
}

/** 打印模板保存设计 Request VO */
export interface AjPrintDesignReqVO {
  id: number; // 编号
  content: string; // 模板内容 JSON
  setCode?: string; // 关联的数据集编码：不传沿用原关联，传空串解除关联
  version: number; // 版本号：取自详情或上次保存设计的返回值
}

/** 打印模板复制 Request VO */
export interface AjPrintCopyReqVO {
  id: number; // 源模板编号
  code: string; // 新模板编码
  name: string; // 新模板名称
}

/** 打印模板取数 Request VO */
export interface AjPrintDataReqVO {
  id: number; // 模板编号
  version: number; // 打开时的版本号：模板已被修改时拒绝，提示重新打开
  setParam?: string; // 查询参数 JSON：按数据集编码分组，每组是参数名到参数值的映射
}

/** 查询打印模板分页：与大屏、文档共用列表的查询条件、返回字段；备注在 description */
export function getPrintPage(params: AjReportPageReqVO) {
  return requestClient.get<PageResult<AjReportRespVO>>(
    '/report/aj/print/page',
    { params },
  );
}

/** 查询打印模板 */
export function getPrint(id: number) {
  return requestClient.get<AjPrintRespVO | null>('/report/aj/print/get', {
    params: { id },
  });
}

/** 按编码查询打印模板 */
export function getPrintByCode(code: string, signal?: AbortSignal) {
  return requestClient.get<AjPrintRespVO>('/report/aj/print/get-by-code', {
    params: { code },
    signal,
  });
}

/** 新增打印模板 */
export function createPrint(data: AjPrintSaveReqVO) {
  return requestClient.post<number>('/report/aj/print/create', data);
}

/** 更新打印模板：只改名称、备注，必须带 version */
export function updatePrint(data: AjPrintSaveReqVO) {
  return requestClient.put<boolean>('/report/aj/print/update', data);
}

/** 保存打印模板设计：返回新的版本号 */
export function designPrint(data: AjPrintDesignReqVO) {
  return requestClient.put<number>('/report/aj/print/design', data);
}

/** 删除打印模板 */
export function deletePrint(id: number) {
  return requestClient.delete<boolean>('/report/aj/print/delete', {
    params: { id },
  });
}

/** 复制打印模板 */
export function copyPrint(data: AjPrintCopyReqVO) {
  return requestClient.post<number>('/report/aj/print/copy', data);
}

/** 查询打印模板关联的数据集（只含打印用到的字段）：未关联或数据集已删除时为空 */
export function getPrintDataSet(id: number) {
  return requestClient.get<AjDataSetCodeRespVO | null>(
    '/report/aj/print/get-data-set',
    { params: { id } },
  );
}

/** 按打印模板关联的数据集取数 */
export function getPrintData(data: AjPrintDataReqVO) {
  return requestClient.post<Record<string, any>[]>(
    '/report/aj/print/data',
    data,
    { timeout: AJ_DATA_REQUEST_TIMEOUT },
  );
}

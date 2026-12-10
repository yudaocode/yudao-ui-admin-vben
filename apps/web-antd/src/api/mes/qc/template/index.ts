import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 质检方案分页 Request VO */
export interface MesQcTemplatePageReqVO extends PageParam {
  code?: string; // 方案编号
  name?: string; // 方案名称
  type?: number; // 检测种类
  status?: number; // 状态
}

/** MES 质检方案新增/修改 Request VO */
export interface MesQcTemplateSaveReqVO {
  id?: number; // 编号
  code: string; // 方案编号
  name: string; // 方案名称
  types: number[]; // 检测种类（1-IQC 2-IPQC 3-OQC 4-RQC，字典 mes_qc_type）
  status: number; // 状态
  remark?: string; // 备注
}

/** MES 质检方案 Response VO */
export interface MesQcTemplateRespVO {
  id: number; // 编号
  code: string; // 方案编号
  name: string; // 方案名称
  types: number[]; // 检测种类
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询质检方案分页 */
export function getTemplatePage(params: MesQcTemplatePageReqVO) {
  return requestClient.get<PageResult<MesQcTemplateRespVO>>(
    '/mes/qc/template/page',
    { params },
  );
}

/** 查询质检方案 */
export function getTemplate(id: number) {
  return requestClient.get<MesQcTemplateRespVO>(
    `/mes/qc/template/get?id=${id}`,
  );
}

/** 新增质检方案 */
export function createTemplate(data: MesQcTemplateSaveReqVO) {
  return requestClient.post<number>('/mes/qc/template/create', data);
}

/** 更新质检方案 */
export function updateTemplate(data: MesQcTemplateSaveReqVO) {
  return requestClient.put<boolean>('/mes/qc/template/update', data);
}

/** 删除质检方案 */
export function deleteTemplate(id: number) {
  return requestClient.delete<boolean>(`/mes/qc/template/delete?id=${id}`);
}

/** 导出质检方案 Excel */
export function exportTemplate(params: MesQcTemplatePageReqVO) {
  return requestClient.download('/mes/qc/template/export-excel', { params });
}

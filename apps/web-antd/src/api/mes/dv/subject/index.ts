import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 点检保养项目分页 Request VO */
export interface MesDvSubjectPageReqVO extends PageParam {
  code?: string; // 项目编码
  name?: string; // 项目名称
  type?: number; // 项目类型
  status?: number; // 状态
}

/** MES 点检保养项目新增/修改 Request VO */
export interface MesDvSubjectSaveReqVO {
  id?: number; // 编号
  code: string; // 项目编码
  name?: string; // 项目名称
  type: number; // 项目类型
  content: string; // 项目内容
  standard?: string; // 标准
  status: number; // 状态
  remark?: string; // 备注
}

/** MES 点检保养项目 Response VO */
export interface MesDvSubjectRespVO {
  id: number; // 编号
  code: string; // 项目编码
  name?: string; // 项目名称
  type: number; // 项目类型
  content: string; // 项目内容
  standard?: string; // 标准
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询点检保养项目分页 */
export function getSubjectPage(params: MesDvSubjectPageReqVO) {
  return requestClient.get<PageResult<MesDvSubjectRespVO>>(
    '/mes/dv/subject/page',
    { params },
  );
}

/** 查询点检保养项目精简列表 */
export function getSimpleSubjectList() {
  return requestClient.get<MesDvSubjectRespVO[]>('/mes/dv/subject/simple-list');
}

/** 查询点检保养项目 */
export function getSubject(id: number) {
  return requestClient.get<MesDvSubjectRespVO>(`/mes/dv/subject/get?id=${id}`);
}

/** 新增点检保养项目 */
export function createSubject(data: MesDvSubjectSaveReqVO) {
  return requestClient.post<number>('/mes/dv/subject/create', data);
}

/** 更新点检保养项目 */
export function updateSubject(data: MesDvSubjectSaveReqVO) {
  return requestClient.put<boolean>('/mes/dv/subject/update', data);
}

/** 删除点检保养项目 */
export function deleteSubject(id: number) {
  return requestClient.delete<boolean>(`/mes/dv/subject/delete?id=${id}`);
}

/** 导出点检保养项目 Excel */
export function exportSubject(params: MesDvSubjectPageReqVO) {
  return requestClient.download('/mes/dv/subject/export-excel', { params });
}

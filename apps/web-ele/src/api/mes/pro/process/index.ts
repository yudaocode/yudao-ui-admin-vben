import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 生产工序分页 Request VO */
export interface MesProProcessPageReqVO extends PageParam {
  code?: string; // 工序编码
  name?: string; // 工序名称
  status?: number; // 状态
  createTime?: string[]; // 创建时间
}

/** MES 生产工序新增/修改 Request VO */
export interface MesProProcessSaveReqVO {
  id?: number; // 编号
  code: string; // 工序编码
  name: string; // 工序名称
  attention?: string; // 工艺要求
  status: number; // 状态
  remark?: string; // 备注
}

/** MES 生产工序 Response VO */
export interface MesProProcessRespVO {
  id: number; // 编号
  code: string; // 工序编码
  name: string; // 工序名称
  attention?: string; // 工艺要求
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询生产工序分页 */
export function getProcessPage(params: MesProProcessPageReqVO) {
  return requestClient.get<PageResult<MesProProcessRespVO>>(
    '/mes/pro/process/page',
    { params },
  );
}

/** 查询生产工序精简列表 */
export function getSimpleProcessList() {
  return requestClient.get<MesProProcessRespVO[]>(
    '/mes/pro/process/simple-list',
  );
}

/** 查询生产工序详情 */
export function getProcess(id: number) {
  return requestClient.get<MesProProcessRespVO>(
    `/mes/pro/process/get?id=${id}`,
  );
}

/** 新增生产工序 */
export function createProcess(data: MesProProcessSaveReqVO) {
  return requestClient.post<number>('/mes/pro/process/create', data);
}

/** 修改生产工序 */
export function updateProcess(data: MesProProcessSaveReqVO) {
  return requestClient.put<boolean>('/mes/pro/process/update', data);
}

/** 删除生产工序 */
export function deleteProcess(id: number) {
  return requestClient.delete<boolean>(`/mes/pro/process/delete?id=${id}`);
}

/** 导出生产工序 Excel */
export function exportProcess(params: MesProProcessPageReqVO) {
  return requestClient.download('/mes/pro/process/export-excel', { params });
}

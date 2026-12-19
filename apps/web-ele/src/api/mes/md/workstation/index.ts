import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 工作站分页 Request VO */
export interface MesMdWorkstationPageReqVO extends PageParam {
  code?: string; // 工作站编码
  name?: string; // 工作站名称
  workshopId?: number; // 所在车间编号
  processId?: number; // 工序编号
  status?: number; // 状态
}

/** MES 工作站新增/修改 Request VO */
export interface MesMdWorkstationSaveReqVO {
  id?: number; // 工作站编号
  code: string; // 工作站编码
  name: string; // 工作站名称
  address?: string; // 工作站地点
  workshopId: number; // 所在车间编号
  processId: number; // 工序编号
  warehouseId?: number; // 线边库编号
  locationId?: number; // 库区编号
  areaId?: number; // 库位编号
  status: number; // 状态
  remark?: string; // 备注
}

/** MES 工作站 Response VO */
export interface MesMdWorkstationRespVO {
  id: number; // 工作站编号
  code: string; // 工作站编码
  name: string; // 工作站名称
  address?: string; // 工作站地点
  workshopId: number; // 所在车间编号
  workshopName?: string; // 车间名称
  processId?: number; // 工序编号
  processName?: string; // 工序名称
  warehouseId?: number; // 线边库编号
  locationId?: number; // 库区编号
  areaId?: number; // 库位编号
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询工作站分页 */
export function getWorkstationPage(params: MesMdWorkstationPageReqVO) {
  return requestClient.get<PageResult<MesMdWorkstationRespVO>>(
    '/mes/md-workstation/page',
    { params },
  );
}

/** 查询工作站 */
export function getWorkstation(id: number) {
  return requestClient.get<MesMdWorkstationRespVO>(
    `/mes/md-workstation/get?id=${id}`,
  );
}

/** 新增工作站 */
export function createWorkstation(data: MesMdWorkstationSaveReqVO) {
  return requestClient.post<number>('/mes/md-workstation/create', data);
}

/** 更新工作站 */
export function updateWorkstation(data: MesMdWorkstationSaveReqVO) {
  return requestClient.put<boolean>('/mes/md-workstation/update', data);
}

/** 删除工作站 */
export function deleteWorkstation(id: number) {
  return requestClient.delete<boolean>(`/mes/md-workstation/delete?id=${id}`);
}

/** 导出工作站 Excel */
export function exportWorkstation(params: MesMdWorkstationPageReqVO) {
  return requestClient.download('/mes/md-workstation/export-excel', { params });
}

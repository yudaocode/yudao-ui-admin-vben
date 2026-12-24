import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 车间分页 Request VO */
export interface MesMdWorkshopPageReqVO extends PageParam {
  code?: string; // 车间编码
  name?: string; // 车间名称
  status?: number; // 状态
}

/** MES 车间新增/修改 Request VO */
export interface MesMdWorkshopSaveReqVO {
  id?: number; // 车间编号
  code: string; // 车间编码
  name: string; // 车间名称
  area?: number; // 面积
  chargeUserId?: number; // 负责人用户编号
  status: number; // 状态
  remark?: string; // 备注
}

/** MES 车间 Response VO */
export interface MesMdWorkshopRespVO {
  id: number; // 车间编号
  code: string; // 车间编码
  name: string; // 车间名称
  area?: number; // 面积
  chargeUserId?: number; // 负责人用户编号
  chargeUserName?: string; // 负责人名称
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询车间分页 */
export function getWorkshopPage(params: MesMdWorkshopPageReqVO) {
  return requestClient.get<PageResult<MesMdWorkshopRespVO>>(
    '/mes/md-workshop/page',
    { params },
  );
}

/** 查询车间精简列表 */
export function getSimpleWorkshopList(status?: number) {
  return requestClient.get<MesMdWorkshopRespVO[]>(
    '/mes/md-workshop/simple-list',
    { params: { status } },
  );
}

/** 查询车间 */
export function getWorkshop(id: number) {
  return requestClient.get<MesMdWorkshopRespVO | null>(
    `/mes/md-workshop/get?id=${id}`,
  );
}

/** 新增车间 */
export function createWorkshop(data: MesMdWorkshopSaveReqVO) {
  return requestClient.post<number>('/mes/md-workshop/create', data);
}

/** 更新车间 */
export function updateWorkshop(data: MesMdWorkshopSaveReqVO) {
  return requestClient.put<boolean>('/mes/md-workshop/update', data);
}

/** 删除车间 */
export function deleteWorkshop(id: number) {
  return requestClient.delete<boolean>(`/mes/md-workshop/delete?id=${id}`);
}

/** 导出车间 Excel */
export function exportWorkshop(params: MesMdWorkshopPageReqVO) {
  return requestClient.download('/mes/md-workshop/export-excel', { params });
}

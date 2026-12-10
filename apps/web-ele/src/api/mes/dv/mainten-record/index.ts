import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 设备保养记录分页 Request VO */
export interface MesDvMaintenRecordPageReqVO extends PageParam {
  planId?: number; // 保养计划编号
  machineryId?: number; // 设备编号
  userId?: number; // 保养人编号
  maintenTime?: string[]; // 保养时间
}

/** MES 设备保养记录新增/修改 Request VO */
export interface MesDvMaintenRecordSaveReqVO {
  id?: number; // 编号
  planId?: number; // 计划编号
  machineryId: number; // 设备编号
  maintenTime: Date | number; // 保养时间
  userId?: number; // 用户编号
  remark?: string; // 备注
}

/** MES 设备保养记录 Response VO */
export interface MesDvMaintenRecordRespVO {
  id: number; // 编号
  planId?: number; // 计划编号
  planName?: string; // 计划名称
  planCode?: string; // 计划编码
  planStartDate?: Date; // 开始时间
  planEndDate?: Date; // 结束日期
  planCycleType?: number; // 频率类型
  planCycleCount?: number; // 频率数量
  machineryId: number; // 设备编号
  machineryCode?: string; // 设备编码
  machineryName?: string; // 设备名称
  machineryBrand?: string; // 品牌
  machinerySpecification?: string; // 规格型号
  maintenTime: Date | number; // 保养时间
  userId?: number; // 用户编号
  nickname?: string; // 保养人名称
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询设备保养记录分页 */
export function getMaintenRecordPage(params: MesDvMaintenRecordPageReqVO) {
  return requestClient.get<PageResult<MesDvMaintenRecordRespVO>>(
    '/mes/dv/mainten-record/page',
    { params },
  );
}

/** 查询设备保养记录 */
export function getMaintenRecord(id: number) {
  return requestClient.get<MesDvMaintenRecordRespVO>(
    `/mes/dv/mainten-record/get?id=${id}`,
  );
}

/** 新增设备保养记录 */
export function createMaintenRecord(data: MesDvMaintenRecordSaveReqVO) {
  return requestClient.post<number>('/mes/dv/mainten-record/create', data);
}

/** 更新设备保养记录 */
export function updateMaintenRecord(data: MesDvMaintenRecordSaveReqVO) {
  return requestClient.put<boolean>('/mes/dv/mainten-record/update', data);
}

/** 提交设备保养记录（草稿→已提交） */
export function submitMaintenRecord(id: number) {
  return requestClient.put<boolean>(`/mes/dv/mainten-record/submit?id=${id}`);
}

/** 删除设备保养记录 */
export function deleteMaintenRecord(id: number) {
  return requestClient.delete<boolean>(
    `/mes/dv/mainten-record/delete?id=${id}`,
  );
}

/** 导出设备保养记录 Excel */
export function exportMaintenRecord(params: MesDvMaintenRecordPageReqVO) {
  return requestClient.download('/mes/dv/mainten-record/export-excel', {
    params,
  });
}

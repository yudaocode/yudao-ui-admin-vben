import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 上下工记录流水分页 Request VO */
export interface MesProWorkRecordLogPageReqVO extends PageParam {
  userId?: number; // 用户编号
  workstationId?: number; // 工作站编号
  type?: number; // 操作类型（1=上工 2=下工）
  createTime?: string[]; // 创建时间
}

/** MES 上下工记录流水 Response VO */
export interface MesProWorkRecordLogRespVO {
  id: number; // 编号
  userId?: number; // 用户编号
  userNickname?: string; // 用户昵称
  workstationId?: number; // 工作站编号
  workstationCode?: string; // 工作站编码
  workstationName?: string; // 工作站名称
  type?: number; // 操作类型（1=上工 2=下工）
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** MES 当前用户工作站绑定状态 Response VO */
export interface MesProWorkRecordRespVO {
  userId?: number; // 用户编号
  userNickname?: string; // 用户昵称
  workstationId?: number; // 工作站编号
  workstationCode?: string; // 工作站编码
  workstationName?: string; // 工作站名称
  type?: number; // 当前状态
  clockInTime?: Date; // 上工时间
  clockOutTime?: Date; // 下工时间
}

/** 查询工作记录流水分页 */
export function getWorkRecordLogPage(params: MesProWorkRecordLogPageReqVO) {
  return requestClient.get<PageResult<MesProWorkRecordLogRespVO>>(
    '/mes/pro/workrecord/log/page',
    { params },
  );
}

/** 查询工作记录流水 */
export function getWorkRecordLog(id: number) {
  return requestClient.get<MesProWorkRecordLogRespVO>(
    `/mes/pro/workrecord/log/get?id=${id}`,
  );
}

/** 导出工作记录流水 Excel */
export function exportWorkRecordLog(params: MesProWorkRecordLogPageReqVO) {
  return requestClient.download('/mes/pro/workrecord/log/export-excel', {
    params,
  });
}

/** 上线（绑定工作站） */
export function clockInWorkRecord(workstationId: number) {
  return requestClient.put<number>('/mes/pro/workrecord/clock-in', null, {
    params: { workstationId },
  });
}

/** 下线（解绑工作站） */
export function clockOutWorkRecord() {
  return requestClient.put<number>('/mes/pro/workrecord/clock-out');
}

/** 查询当前用户绑定的工作站状态 */
export function getMyWorkRecord() {
  return requestClient.get<MesProWorkRecordRespVO>(
    '/mes/pro/workrecord/get-my',
  );
}

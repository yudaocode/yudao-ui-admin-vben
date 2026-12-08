import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 请假申请分页 Request VO */
export interface BpmOALeavePageReqVO extends PageParam {
  status?: number; // 审批结果，参见 BpmProcessInstanceStatusEnum 枚举
  type?: number; // 请假类型
  reason?: string; // 原因
  createTime?: string[]; // 申请时间
}

/** 请假申请创建 Request VO */
export interface BpmOALeaveCreateReqVO {
  type: number; // 请假类型
  reason: string; // 原因
  startTime: number; // 开始时间
  endTime: number; // 结束时间
  startUserSelectAssignees?: Record<string, number[]>; // 发起人自选审批人 Map
}

/** 请假申请修改 Request VO，只提交业务编号和修改后的业务字段 */
export interface BpmOALeaveUpdateReqVO {
  id: number; // 请假表单主键
  type?: number; // 请假类型
  startTime?: number; // 开始时间
  endTime?: number; // 结束时间
  reason?: string; // 原因
}

/** 请假申请 Response VO */
export interface BpmOALeaveRespVO {
  id: number; // 请假表单主键
  status: number; // 审批结果，参见 BpmProcessInstanceStatusEnum 枚举
  type: number; // 请假类型
  reason: string; // 原因
  processInstanceId: string; // 流程实例编号
  startTime: number; // 开始时间
  endTime: number; // 结束时间
  createTime: Date; // 申请时间
}

/** 创建请假申请 */
export function createLeave(data: BpmOALeaveCreateReqVO) {
  return requestClient.post<number>('/bpm/oa/leave/create', data);
}

/** 更新请假申请，只提交业务编号和修改后的业务字段 */
export function updateLeave(data: BpmOALeaveUpdateReqVO) {
  return requestClient.put<boolean>('/bpm/oa/leave/update', data);
}

/** 获得请假申请 */
export function getLeave(id: number) {
  return requestClient.get<BpmOALeaveRespVO>(`/bpm/oa/leave/get?id=${id}`);
}

/** 获得请假申请分页 */
export function getLeavePage(params: BpmOALeavePageReqVO) {
  return requestClient.get<PageResult<BpmOALeaveRespVO>>(
    '/bpm/oa/leave/page',
    { params },
  );
}

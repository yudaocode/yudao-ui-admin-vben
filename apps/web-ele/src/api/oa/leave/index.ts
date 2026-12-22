import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** OA 请假申请 */
export interface OaLeaveApplyRespVO {
  id?: number; // 编号
  title?: string; // 标题
  urgency?: number; // 紧急程度，字典 oa_apply_urgency
  type?: number; // 请假类型，字典 oa_leave_type
  startTime?: Date; // 开始时间
  endTime?: Date; // 结束时间
  days?: number; // 天数
  reason?: string; // 申请原因
  status?: number; // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string; // 流程实例编号
  fileUrls?: string[]; // 附件地址列表
  creator?: string; // 申请人编号
  creatorName?: string; // 申请人昵称
  createTime?: Date; // 申请时间
  startUserSelectAssignees?: Record<string, number[]>; // 发起人自选审批人
}

/** 请假申请新增/修改 Request VO */
export interface OaLeaveApplySaveReqVO {
  id?: number; // 申请编号
  title?: string; // 标题
  urgency?: number; // 紧急程度，字典 oa_apply_urgency
  type?: number; // 请假类型，字典 oa_leave_type
  startTime?: Date; // 开始时间
  endTime?: Date; // 结束时间
  reason?: string; // 申请原因
  fileUrls?: string[]; // 附件地址列表
}

/** 请假申请分页 Request VO */
export interface OaLeaveApplyPageReqVO extends PageParam {
  title?: string; // 标题
  status?: number; // 审批状态
}

/** 查询本人请假申请分页 */
export function getLeaveApplyPage(params: OaLeaveApplyPageReqVO) {
  return requestClient.get<PageResult<OaLeaveApplyRespVO>>(
    '/oa/leave-apply/page',
    { params },
  );
}

/** 查询请假申请详情 */
export function getLeaveApply(id: number) {
  return requestClient.get<OaLeaveApplyRespVO>('/oa/leave-apply/get', {
    params: { id },
  });
}

/** 新增请假申请草稿 */
export function createLeaveApply(data: OaLeaveApplySaveReqVO) {
  return requestClient.post<number>('/oa/leave-apply/create', data);
}

/** 更新请假申请草稿 */
export function updateLeaveApply(data: OaLeaveApplySaveReqVO) {
  return requestClient.put<boolean>('/oa/leave-apply/update', data);
}

/** 提交请假申请 */
export function submitLeaveApply(
  id: number,
  startUserSelectAssignees: Record<string, number[]>,
) {
  return requestClient.post<boolean>('/oa/leave-apply/submit', {
    id,
    startUserSelectAssignees,
  });
}

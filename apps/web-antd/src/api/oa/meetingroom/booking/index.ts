import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** OA 会议室预定 */
export interface OaMeetingRoomBookingRespVO {
  id?: number; // 编号
  no?: string; // 预定单号
  roomId?: number; // 会议室编号
  roomName?: string; // 会议室
  roomLocation?: string; // 位置
  roomType?: number; // 会议室类型
  title?: string; // 会议主题
  startTime?: Date; // 开始时间
  endTime?: Date; // 结束时间
  moderatorUserId?: number; // 主持人编号
  moderatorName?: string; // 主持人
  attendeeUserIds: number[]; // 参会人编号
  attendeeNames?: string[]; // 参会人
  reminderType?: number; // 提醒方式
  description?: string; // 会议内容
  deptId?: number; // 申请部门编号
  deptName?: string; // 申请部门
  creatorName?: string; // 申请人
  status?: number; // 审批状态
  useStatus?: number; // 使用状态
  needApproval?: boolean; // 需要审批
  processInstanceId?: string; // 流程实例编号
  remark?: string; // 备注
  fileUrls: string[]; // 附件
  createTime?: Date; // 创建时间
}

/** 会议室预定新增/修改 Request VO */
export interface OaMeetingRoomBookingSaveReqVO {
  id?: number; // 编号
  roomId?: number; // 会议室编号
  title?: string; // 会议主题
  startTime?: Date; // 开始时间
  endTime?: Date; // 结束时间
  moderatorUserId?: number; // 主持人编号
  attendeeUserIds: number[]; // 参会人编号
  reminderType?: number; // 提醒方式
  description?: string; // 会议内容
  remark?: string; // 备注
  fileUrls: string[]; // 附件
}

/** 会议室预定分页 Request VO */
export interface OaMeetingRoomBookingPageReqVO extends PageParam {
  no?: string; // 单据编号
  roomName?: string; // 会议室名称
  title?: string; // 会议主题
  moderatorName?: string; // 主持人姓名
  deptId?: number; // 申请部门编号
  status?: number; // 审批状态
  useStatus?: number; // 使用状态
  startTime?: string[]; // 会议开始时间
  endTime?: string[]; // 会议结束时间
  creator?: string; // 创建人编号
  createTime?: string[]; // 创建时间
}

/** 查询会议室预定分页 */
export function getMeetingRoomBookingPage(
  params: OaMeetingRoomBookingPageReqVO,
) {
  return requestClient.get<PageResult<OaMeetingRoomBookingRespVO>>(
    '/oa/meeting-room-booking/page',
    { params },
  );
}

/** 查询会议室预定详情 */
export function getMeetingRoomBooking(id: number) {
  return requestClient.get<OaMeetingRoomBookingRespVO>(
    '/oa/meeting-room-booking/get',
    { params: { id } },
  );
}

/** 新增会议室预定 */
export function createMeetingRoomBooking(
  data: Partial<OaMeetingRoomBookingSaveReqVO>,
) {
  return requestClient.post<number>('/oa/meeting-room-booking/create', data);
}

/** 修改会议室预定 */
export function updateMeetingRoomBooking(
  data: Partial<OaMeetingRoomBookingSaveReqVO>,
) {
  return requestClient.put<boolean>('/oa/meeting-room-booking/update', data);
}

/** 删除会议室预定 */
export function deleteMeetingRoomBooking(id: number) {
  return requestClient.delete<boolean>('/oa/meeting-room-booking/delete', {
    params: { id },
  });
}

/** 提交会议室预定 */
export function submitMeetingRoomBooking(id: number) {
  return requestClient.put<boolean>('/oa/meeting-room-booking/submit', null, {
    params: { id },
  });
}

/** 取消会议室预定 */
export function cancelMeetingRoomBooking(id: number) {
  return requestClient.put<boolean>('/oa/meeting-room-booking/cancel', null, {
    params: { id },
  });
}

/** 开始使用会议室预定 */
export function startMeetingRoomBooking(id: number) {
  return requestClient.put<boolean>('/oa/meeting-room-booking/start', null, {
    params: { id },
  });
}

/** 完成使用会议室预定 */
export function finishMeetingRoomBooking(id: number) {
  return requestClient.put<boolean>('/oa/meeting-room-booking/finish', null, {
    params: { id },
  });
}

/** 查询会议室日程 */
export function getMeetingRoomBookingSchedule(
  roomId: number,
  startTime: string,
  endTime: string,
) {
  return requestClient.get<OaMeetingRoomBookingRespVO[]>(
    '/oa/meeting-room-booking/schedule',
    { params: { roomId, startTime, endTime } },
  );
}

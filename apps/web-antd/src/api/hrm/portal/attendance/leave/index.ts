import type { HrmAttendanceLeaveRespVO } from '#/api/hrm/attendance/leave';

import { requestClient } from '#/api/request';

/** 请假创建 */
export interface HrmAttendanceLeaveCreateReqVO {
  type?: string; // 请假类型
  startTime?: Date | number; // 请假开始时间
  endTime?: Date | number; // 请假结束时间
  day?: number; // 请假天数
  reason?: string; // 请假事由
  remark?: string; // 备注
}

/** 查询我的请假申请列表 */
export function getMyAttendanceLeaveList() {
  return requestClient.get<HrmAttendanceLeaveRespVO[]>(
    '/hrm/portal/attendance/leave/list',
  );
}

/** 新增我的请假申请 */
export function createMyAttendanceLeave(data: HrmAttendanceLeaveCreateReqVO) {
  return requestClient.post<number>(
    '/hrm/portal/attendance/leave/create',
    data,
  );
}

/** 取消我的请假申请 */
export function cancelMyAttendanceLeave(id: number, reason: string) {
  return requestClient.put<boolean>('/hrm/portal/attendance/leave/cancel', {
    id,
    reason,
  });
}

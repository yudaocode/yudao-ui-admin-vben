import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 考勤打卡 */
export interface HrmAttendanceClockRespVO {
  id: number; // 打卡记录编号
  employeeId?: number; // 打卡员工编号
  clockTime?: Date | number; // 打卡时间
  type: number; // 打卡类型
  attendanceTime?: Date | number; // 应打卡时间
  sourceType?: number; // 打卡来源
  status?: number; // 打卡状态
  stage?: number; // 打卡阶段
  address?: string; // 打卡地址
  longitude?: number; // 经度
  latitude?: number; // 纬度
  ssid?: string; // WiFi 名称
  mac?: string; // WiFi MAC 地址
  remark?: string; // 备注
  employeeName?: string; // 员工姓名
  jobNumber?: string; // 工号
  deptId?: number; // 部门编号
  deptName?: string; // 部门名称
  postName?: string; // 职位名称
  createTime?: Date; // 创建时间
}

/** HRM 打卡记录保存 Request VO */
export interface HrmAttendanceClockSaveReqVO {
  id?: number; // 打卡记录编号
  employeeId?: number; // 打卡员工编号
  clockTime?: Date | number; // 打卡时间
  type: number; // 打卡类型
  attendanceTime?: Date | number; // 应打卡时间
  address?: string; // 打卡地址
  longitude?: number; // 经度
  latitude?: number; // 纬度
  ssid?: string; // WiFi 名称
  mac?: string; // WiFi MAC 地址
  remark?: string; // 备注
}

/** 员工实际班次 */
export interface HrmAttendanceClockShiftRespVO {
  startTime: Date; // 上班时间
  endTime: Date; // 下班时间
  clockInStartTime: Date; // 上班打卡开始时间
  clockInEndTime: Date; // 上班打卡结束时间
  clockOutStartTime: Date; // 下班打卡开始时间
  clockOutEndTime: Date; // 下班打卡结束时间
}

/** HRM 打卡记录分页 Request VO */
export interface HrmAttendanceClockPageReqVO extends PageParam {
  search?: string; // 员工姓名或工号，模糊匹配
  employeeId?: number; // 员工编号
  deptIds?: number[]; // 部门编号数组
  type?: number; // 考勤打卡类型，参见 HrmAttendanceClockTypeEnum 枚举
  status?: number; // 考勤打卡状态，参见 HrmAttendanceClockStatusEnum 枚举
  sourceTypes?: number[]; // 来源类型数组，参见 HrmAttendanceClockSourceEnum 枚举
  address?: string; // 打卡地点，模糊匹配
  attendanceTime?: string[]; // 上班日期范围
  clockTime?: Date[]; // 实际打卡时间范围
}

/** 查询考勤打卡分页 */
export function getAttendanceClockPage(params: HrmAttendanceClockPageReqVO) {
  return requestClient.get<PageResult<HrmAttendanceClockRespVO>>(
    '/hrm/attendance/clock/page',
    { params },
  );
}

/** 查询打卡记录 */
export function getAttendanceClock(id: number) {
  return requestClient.get<HrmAttendanceClockRespVO>(
    `/hrm/attendance/clock/get?id=${id}`,
  );
}

/** 获得员工实际班次和允许打卡时间 */
export function getAttendanceClockShift(params: {
  attendanceTime: string;
  employeeId: number;
}) {
  return requestClient.get<HrmAttendanceClockShiftRespVO | undefined>(
    '/hrm/attendance/clock/get-shift',
    { params },
  );
}

/** 导出打卡记录 Excel */
export function exportAttendanceClock(params: HrmAttendanceClockPageReqVO) {
  return requestClient.download('/hrm/attendance/clock/export-excel', {
    params,
  });
}

/** 新增考勤打卡 */
export function createAttendanceClock(data: HrmAttendanceClockSaveReqVO) {
  return requestClient.post<number>('/hrm/attendance/clock/create', data);
}

/** 更新考勤打卡 */
export function updateAttendanceClock(data: HrmAttendanceClockSaveReqVO) {
  return requestClient.put<boolean>('/hrm/attendance/clock/update', data);
}

/** 删除考勤打卡 */
export function deleteAttendanceClock(id: number) {
  return requestClient.delete<boolean>(`/hrm/attendance/clock/delete?id=${id}`);
}

/** 批量删除考勤打卡 */
export function deleteAttendanceClockList(ids: number[]) {
  return requestClient.delete<boolean>('/hrm/attendance/clock/delete-list', {
    params: { ids: ids.join(',') },
  });
}

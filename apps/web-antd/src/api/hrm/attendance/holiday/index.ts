import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 节假日 */
export interface HrmAttendanceHolidayRespVO {
  id: number; // 节假日编号
  date?: Date; // 日期
  type: number; // 日期类型
  createTime?: Date; // 创建时间
}

/** HRM 考勤节假日保存 Request VO */
export interface HrmAttendanceHolidaySaveReqVO {
  id?: number; // 节假日编号
  date?: Date; // 日期
  type: number; // 日期类型
}

/** HRM 考勤节假日分页 Request VO */
export interface HrmAttendanceHolidayPageReqVO extends PageParam {
  date?: string[]; // 日期范围
  type?: number; // 节假日类型
}

/** 查询节假日分页 */
export function getAttendanceHolidayPage(
  params: HrmAttendanceHolidayPageReqVO,
) {
  return requestClient.get<PageResult<HrmAttendanceHolidayRespVO>>(
    '/hrm/attendance/holiday/page',
    { params },
  );
}

/** 查询考勤节假日 */
export function getAttendanceHoliday(id: number) {
  return requestClient.get<HrmAttendanceHolidayRespVO>(
    '/hrm/attendance/holiday/get',
    { params: { id } },
  );
}

/** 新增节假日 */
export function createAttendanceHoliday(data: HrmAttendanceHolidaySaveReqVO) {
  return requestClient.post<number>('/hrm/attendance/holiday/create', data);
}

/** 更新节假日 */
export function updateAttendanceHoliday(data: HrmAttendanceHolidaySaveReqVO) {
  return requestClient.put<boolean>('/hrm/attendance/holiday/update', data);
}

/** 删除节假日 */
export function deleteAttendanceHoliday(id: number) {
  return requestClient.delete<boolean>('/hrm/attendance/holiday/delete', {
    params: { id },
  });
}

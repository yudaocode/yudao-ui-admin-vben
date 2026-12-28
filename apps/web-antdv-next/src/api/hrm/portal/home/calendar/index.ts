import type { HrmHomeCalendarItemRespVO } from '#/api/hrm/home';

import { requestClient } from '#/api/request';

/** 获得员工端首页日历 */
export function getEmployeeHomeCalendar(params: {
  endDate: string;
  startDate: string;
}) {
  return requestClient.get<HrmHomeCalendarItemRespVO[]>(
    '/hrm/portal/home/calendar',
    { params },
  );
}

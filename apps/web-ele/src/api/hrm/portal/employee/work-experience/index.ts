import type { HrmEmployeeWorkExperienceRespVO } from '#/api/hrm/employee/work-experience';

import { requestClient } from '#/api/request';

/** 查询当前员工的工作经历列表 */
export function getEmployeeWorkExperienceList() {
  return requestClient.get<HrmEmployeeWorkExperienceRespVO[]>(
    '/hrm/portal/employee/work-experience/list',
  );
}

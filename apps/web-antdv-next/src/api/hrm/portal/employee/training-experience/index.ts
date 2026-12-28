import type { HrmEmployeeTrainingExperienceRespVO } from '#/api/hrm/employee/training-experience';

import { requestClient } from '#/api/request';

/** 查询当前员工的培训经历列表 */
export function getEmployeeTrainingExperienceList() {
  return requestClient.get<HrmEmployeeTrainingExperienceRespVO[]>(
    '/hrm/portal/employee/training-experience/list',
  );
}

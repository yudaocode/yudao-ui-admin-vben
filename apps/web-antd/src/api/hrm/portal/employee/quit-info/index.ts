import type { HrmEmployeeQuitInfoRespVO } from '#/api/hrm/employee/quit-info';

import { requestClient } from '#/api/request';

/** 查询当前员工的离职信息 */
export function getEmployeeQuitInfo() {
  return requestClient.get<HrmEmployeeQuitInfoRespVO>(
    '/hrm/portal/employee/quit-info/get',
  );
}

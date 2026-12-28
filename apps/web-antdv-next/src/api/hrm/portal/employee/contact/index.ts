import type { HrmEmployeeContactRespVO } from '#/api/hrm/employee/contact';

import { requestClient } from '#/api/request';

/** 查询当前员工的联系人列表 */
export function getEmployeeContactList() {
  return requestClient.get<HrmEmployeeContactRespVO[]>(
    '/hrm/portal/employee/contact/list',
  );
}

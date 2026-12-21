import type { HrmEmployeeFieldConfigRespVO } from '#/api/hrm/employee/config';

import { requestClient } from '#/api/request';

/** 查询当前员工的档案字段配置列表 */
export function getEmployeeFieldConfigList() {
  return requestClient.get<HrmEmployeeFieldConfigRespVO[]>(
    '/hrm/portal/employee/field-config/list',
  );
}

import type { HrmEmployeeCertificateRespVO } from '#/api/hrm/employee/certificate';

import { requestClient } from '#/api/request';

/** 获得当前员工的证书列表 */
export function getEmployeeCertificateList() {
  return requestClient.get<HrmEmployeeCertificateRespVO[]>(
    '/hrm/portal/employee/certificate/list',
  );
}

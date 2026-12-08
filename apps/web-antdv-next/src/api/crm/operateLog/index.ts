import type { PageParam, PageResult } from '@vben/request';

import type { OperateLogRespVO } from '#/api/system/operate-log';

import { requestClient } from '#/api/request';

/** CRM 操作日志 Request VO */
export interface CrmOperateLogPageReqVO extends PageParam {
  bizType: number; // 数据类型，参见 CrmBizTypeEnum 枚举
  bizId: number; // 数据编号
}

/** 获得操作日志 */
export function getOperateLogPage(params: CrmOperateLogPageReqVO) {
  return requestClient.get<PageResult<OperateLogRespVO>>(
    '/crm/operate-log/page',
    { params },
  );
}

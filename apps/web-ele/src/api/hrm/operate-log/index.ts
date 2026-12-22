import type { PageParam, PageResult } from '@vben/request';

import type { OperateLogRespVO } from '#/api/system/operate-log';

import { requestClient } from '#/api/request';

/** 操作日志分页 Request VO */
export interface HrmOperateLogPageReqVO extends PageParam {
  bizType: number; // 业务类型
  bizId: number; // 业务编号
}

/** 查询操作日志分页 */
export function getOperateLogPage(params: HrmOperateLogPageReqVO) {
  return requestClient.get<PageResult<OperateLogRespVO>>(
    '/hrm/operate-log/page',
    { params },
  );
}

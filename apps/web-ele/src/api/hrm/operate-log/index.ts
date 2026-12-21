import type { PageResult } from '@vben/request';

import type { OperateLogRespVO } from '#/api/system/operate-log';

import { requestClient } from '#/api/request';

/** 操作日志查询 */
export interface HrmOperateLogPageReqVO {
  bizType: number; // 业务类型
  bizId: number; // 业务编号
  pageNo?: number;
  pageSize?: number;
}

/** 查询操作日志分页 */
export function getOperateLogPage(params: HrmOperateLogPageReqVO) {
  return requestClient.get<PageResult<OperateLogRespVO>>(
    '/hrm/operate-log/page',
    { params },
  );
}

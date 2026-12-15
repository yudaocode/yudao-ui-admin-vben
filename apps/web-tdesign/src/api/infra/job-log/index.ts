import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace InfraJobLogApi {
  /** 任务日志信息 */
  export interface JobLog {
    id?: number;
    jobId: number;
    handlerName: string;
    handlerParam: string;
    cronExpression: string;
    executeIndex: string;
    beginTime: Date;
    endTime: Date;
    duration: string;
    status: number;
    createTime?: Date;
    result: string;
  }
}

/** 定时任务日志分页 Request VO */
export interface JobLogPageReqVO extends PageParam {
  jobId?: number; // 任务编号
  handlerName?: string; // 处理器的名字，模糊匹配
  beginTime?: string; // 开始执行时间
  endTime?: string; // 结束执行时间
  status?: number; // 任务状态，参见 JobLogStatusEnum 枚举
}

/** 查询任务日志列表 */
export function getJobLogPage(params: JobLogPageReqVO) {
  return requestClient.get<PageResult<InfraJobLogApi.JobLog>>(
    '/infra/job-log/page',
    { params },
  );
}

/** 查询任务日志详情 */
export function getJobLog(id: number) {
  return requestClient.get<InfraJobLogApi.JobLog>(
    `/infra/job-log/get?id=${id}`,
  );
}

/** 导出定时任务日志 */
export function exportJobLog(params: any) {
  return requestClient.download('/infra/job-log/export-excel', { params });
}

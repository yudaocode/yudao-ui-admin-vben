import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 定时任务分页 Request VO */
export interface JobPageReqVO extends PageParam {
  name?: string; // 任务名称，模糊匹配
  status?: number; // 任务状态，参见 JobStatusEnum 枚举
  handlerName?: string; // 处理器的名字，模糊匹配
}

/** 定时任务创建/修改 Request VO */
export interface JobSaveReqVO {
  id?: number; // 任务编号
  name: string; // 任务名称
  handlerName: string; // 处理器的名字
  handlerParam?: string; // 处理器的参数
  cronExpression: string; // CRON 表达式
  retryCount: number; // 重试次数
  retryInterval: number; // 重试间隔
  monitorTimeout?: number; // 监控超时时间
}

/** 定时任务 Response VO */
export interface JobRespVO {
  id: number; // 任务编号
  name: string; // 任务名称
  status: number; // 任务状态，参见 JobStatusEnum 枚举
  handlerName: string; // 处理器的名字
  handlerParam?: string; // 处理器的参数
  cronExpression: string; // CRON 表达式
  retryCount: number; // 重试次数
  retryInterval: number; // 重试间隔
  monitorTimeout?: number; // 监控超时时间
  createTime: Date; // 创建时间
}

/** 查询定时任务分页 */
export function getJobPage(params: JobPageReqVO) {
  return requestClient.get<PageResult<JobRespVO>>('/infra/job/page', {
    params,
  });
}

/** 查询定时任务 */
export function getJob(id: number) {
  return requestClient.get<JobRespVO>(`/infra/job/get?id=${id}`);
}

/** 新增定时任务 */
export function createJob(data: JobSaveReqVO) {
  return requestClient.post<number>('/infra/job/create', data);
}

/** 更新定时任务 */
export function updateJob(data: JobSaveReqVO) {
  return requestClient.put<boolean>('/infra/job/update', data);
}

/** 删除定时任务 */
export function deleteJob(id: number) {
  return requestClient.delete<boolean>(`/infra/job/delete?id=${id}`);
}

/** 批量删除定时任务 */
export function deleteJobList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/infra/job/delete-list?ids=${ids.join(',')}`,
  );
}

/** 导出定时任务 Excel */
export function exportJob(params: JobPageReqVO) {
  return requestClient.download('/infra/job/export-excel', { params });
}

/** 更新定时任务的状态 */
export function updateJobStatus(id: number, status: number) {
  return requestClient.put<boolean>('/infra/job/update-status', undefined, {
    params: {
      id,
      status,
    },
  });
}

/** 触发定时任务（立即执行一次） */
export function triggerJob(id: number) {
  return requestClient.put<boolean>(`/infra/job/trigger?id=${id}`);
}

/** 查询定时任务的下 n 次执行时间 */
export function getJobNextTimes(id: number) {
  return requestClient.get<Date[]>(`/infra/job/get-next-times?id=${id}`);
}

/** 同步定时任务到 Quartz */
export function syncJob() {
  return requestClient.post<boolean>('/infra/job/sync');
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 流程监听器分页 Request VO */
export interface BpmProcessListenerPageReqVO extends PageParam {
  name?: string; // 监听器名字
  type?: string; // 监听器类型
  event?: string; // 监听事件
  status?: number; // 监听器状态，参见 CommonStatusEnum 枚举
}

/** 流程监听器创建/修改 Request VO */
export interface BpmProcessListenerSaveReqVO {
  id?: number; // 编号
  name: string; // 监听器名字
  type: string; // 监听器类型
  status: number; // 监听器状态，参见 CommonStatusEnum 枚举
  event: string; // 监听事件
  valueType: string; // 监听器值类型
  value: string; // 监听器值
}

/** 流程监听器 Response VO */
export interface BpmProcessListenerRespVO {
  id: number; // 编号
  name: string; // 监听器名字
  type: string; // 监听器类型
  status: number; // 监听器状态，参见 CommonStatusEnum 枚举
  event: string; // 监听事件
  valueType: string; // 监听器值类型
  value: string; // 监听器值
  createTime?: Date; // 创建时间
}

/** 查询流程监听器分页 */
export function getProcessListenerPage(params: BpmProcessListenerPageReqVO) {
  return requestClient.get<PageResult<BpmProcessListenerRespVO>>(
    '/bpm/process-listener/page',
    { params },
  );
}

/** 查询流程监听器详情 */
export function getProcessListener(id: number) {
  return requestClient.get<BpmProcessListenerRespVO>(
    `/bpm/process-listener/get?id=${id}`,
  );
}

/** 新增流程监听器 */
export function createProcessListener(data: BpmProcessListenerSaveReqVO) {
  return requestClient.post<number>('/bpm/process-listener/create', data);
}

/** 修改流程监听器 */
export function updateProcessListener(data: BpmProcessListenerSaveReqVO) {
  return requestClient.put<boolean>('/bpm/process-listener/update', data);
}

/** 删除流程监听器 */
export function deleteProcessListener(id: number) {
  return requestClient.delete<boolean>(`/bpm/process-listener/delete?id=${id}`);
}

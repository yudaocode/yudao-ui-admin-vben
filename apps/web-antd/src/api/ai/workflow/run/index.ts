import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 工作流运行 */
export interface AiWorkflowRunRespVO {
  id: number; // 运行编号
  workflowId: number; // 工作流编号
  workflowName?: null | string; // 当前工作流名称；已删除时为空
  version?: null | number; // 版本号：正式运行使用的工作流版本；为空表示草稿调试
  status: number; // 运行状态，见 AiWorkflowRunStatusEnum
  userId?: null | number; // 触发用户编号
  inputs?: null | Record<string, any>; // 调用参数；分页不返回
  outputs?: null | Record<string, any>; // 结束节点输出，仅成功时有值；分页不返回
  errorMessage?: null | string; // 失败原因
  startTime: Date; // 开始时间
  endTime?: Date | null; // 结束时间；运行中为空
  duration?: null | number; // 耗时，单位：毫秒；运行中为空
  createTime?: Date; // 创建时间
  nodes?: AiWorkflowRunNode[]; // 节点摘要，按开始时间升序；仅 /get 返回
}

/** 节点运行摘要；没有记录的节点即未执行 */
export interface AiWorkflowRunNode {
  nodeKey: string; // 图中的节点编号
  iterationIndex?: number; // 循环轮次，从 0 开始；循环外为 -1
  status: number; // 节点状态，见 AiWorkflowNodeRunStatusEnum
  errorMessage?: null | string; // 失败、取消原因
  retryCount?: number; // 已重试次数
  startTime: Date; // 开始时间
  endTime?: Date | null; // 结束时间；运行中为空
  duration?: null | number; // 耗时，单位：毫秒；运行中为空
}

/** 节点运行详情：解析引用后的输入与输出 */
export interface AiWorkflowNodeRunRespVO extends AiWorkflowRunNode {
  nodeName?: null | string; // 快照中节点 data.name
  nodeType: string; // 快照中节点 type
  inputs?: null | Record<string, any>; // 输入，完整保存
  outputs?: null | Record<string, any>; // 输出，完整保存
}

/** 画布调试：运行当前画布（可未保存修改），工作流需已保存 */
export interface AiWorkflowRunDebugReqVO {
  workflowId: number | string; // 工作流编号，运行记录关联该工作流
  graph: string; // 当前画布的图 JSON
  inputs: Record<string, any>; // 开始节点参数
}

/** 单节点试跑：按当前画布只执行一个节点，上游输出手填；不落运行记录 */
export interface AiWorkflowNodeDebugReqVO {
  workflowId: number | string; // 工作流编号，工作流需已保存
  graph: string; // 当前画布的图 JSON
  nodeKey: string; // 试跑的节点编号
  state: Record<string, any>; // 手填的上游输出：key 为节点编号，value 为该节点的输出
}

/** 单节点试跑结果 */
export interface AiWorkflowNodeDebugRespVO {
  status: number; // 节点状态，见 AiWorkflowNodeRunStatusEnum：成功或失败
  inputs?: null | Record<string, any>; // 解析引用后的输入
  outputs?: null | Record<string, any>; // 输出，仅成功时有值
  errorMessage?: null | string; // 失败原因
  duration: number; // 耗时，单位：毫秒
}

/** 正式运行：运行工作流的线上版本 */
export interface AiWorkflowRunCreateReqVO {
  workflowId: number | string; // 工作流编号
  inputs: Record<string, any>; // 开始节点参数
}

/** 人工确认：提交表单值，第一个有效提交生效并从挂起处继续 */
export interface AiWorkflowRunConfirmReqVO {
  runId: number | string; // 运行编号
  nodeKey: string; // 等待确认的节点编号
  iterationIndex?: number; // 循环轮次；循环外为 -1
  values: Record<string, any>; // 表单值，key 为字段名
}

/** AI 工作流运行分页 Request VO */
export interface AiWorkflowRunPageReqVO extends PageParam {
  workflowId?: number; // 工作流编号
  status?: number; // 状态，参见 AiWorkflowRunStatusEnum 枚举
  debug?: boolean; // 是否草稿调试：true 只查草稿调试，false 只查正式运行
  startTime?: string[]; // 开始时间
}

/** 画布调试，返回运行编号 */
export function debugWorkflowRun(data: AiWorkflowRunDebugReqVO) {
  return requestClient.post<number>('/ai1/workflow/run/debug', data);
}

/** 单节点试跑，同步返回这个节点的输入输出 */
export function debugWorkflowNode(data: AiWorkflowNodeDebugReqVO) {
  return requestClient.post<AiWorkflowNodeDebugRespVO>(
    '/ai1/workflow/run/debug-node',
    data,
  );
}

/** 正式运行工作流的线上版本，返回运行编号 */
export function createWorkflowRun(data: AiWorkflowRunCreateReqVO) {
  return requestClient.post<number>('/ai1/workflow/run/create', data);
}

/** 停止运行 */
export function stopWorkflowRun(id: number | string) {
  return requestClient.post<boolean>('/ai1/workflow/run/stop', undefined, {
    params: { id },
  });
}

/** 提交人工确认 */
export function confirmWorkflowRun(data: AiWorkflowRunConfirmReqVO) {
  return requestClient.post<boolean>('/ai1/workflow/run/confirm', data);
}

/** 获得运行（含节点摘要），运行中按 1 秒轮询 */
export function getWorkflowRun(id: number | string) {
  return requestClient.get<AiWorkflowRunRespVO>('/ai1/workflow/run/get', {
    params: { id },
  });
}

/** 获得本次运行使用的图（JSON 字符串） */
export function getWorkflowRunGraph(id: number | string) {
  return requestClient.get<string>('/ai1/workflow/run/get-graph', {
    params: { id },
  });
}

/** 获得节点运行的输入输出快照；循环体内的节点按轮次获取 */
export function getWorkflowRunNode(
  runId: number | string,
  nodeKey: string,
  iterationIndex?: number,
) {
  return requestClient.get<AiWorkflowNodeRunRespVO>(
    '/ai1/workflow/run/get-node',
    { params: { runId, nodeKey, iterationIndex } },
  );
}

/** 获得运行记录分页 */
export function getWorkflowRunPage(params: AiWorkflowRunPageReqVO) {
  return requestClient.get<PageResult<AiWorkflowRunRespVO>>(
    '/ai1/workflow/run/page',
    { params },
  );
}

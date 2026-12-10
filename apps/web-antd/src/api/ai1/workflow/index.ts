import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** AI 工作流分页 Request VO */
export interface AiWorkflowPageReqVO extends PageParam {
  name?: string; // 名称
  code?: string; // 标识
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** AI 工作流新增/修改 Request VO */
export interface AiWorkflowSaveReqVO {
  id?: number; // 编号
  code: string; // 工作流标识
  name: string; // 工作流名称
  remark?: string; // 备注
  graph: string; // 工作流模型
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** AI 工作流 Response VO */
export interface AiWorkflowRespVO {
  id: number; // 编号
  code: string; // 工作流标识
  name: string; // 工作流名称
  remark: string; // 备注
  status: number; // 状态，参见 CommonStatusEnum 枚举
  graph: string; // 工作流模型 JSON
  createTime: Date; // 创建时间
}

/** 查询 AI 工作流分页 */
export function getWorkflowPage(params: AiWorkflowPageReqVO) {
  return requestClient.get<PageResult<AiWorkflowRespVO>>('/ai1/workflow/page', {
    params,
  });
}

/** 查询 AI 工作流 */
export function getWorkflow(id: number) {
  return requestClient.get<AiWorkflowRespVO>(`/ai1/workflow/get?id=${id}`);
}

/** 新增 AI 工作流 */
export function createWorkflow(data: AiWorkflowSaveReqVO) {
  return requestClient.post<number>('/ai1/workflow/create', data);
}

/** 更新 AI 工作流 */
export function updateWorkflow(data: AiWorkflowSaveReqVO) {
  return requestClient.put<boolean>('/ai1/workflow/update', data);
}

/** 删除 AI 工作流 */
export function deleteWorkflow(id: number) {
  return requestClient.delete<boolean>(`/ai1/workflow/delete?id=${id}`);
}

/** 测试工作流 */
export function testWorkflow(data: any) {
  return requestClient.post('/ai1/workflow/test', data);
}

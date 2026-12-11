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
  graph: string; // 工作流图 JSON 字符串
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** AI 工作流 Response VO */
export interface AiWorkflowRespVO {
  id: number; // 编号
  code: string; // 工作流标识
  name: string; // 工作流名称
  remark: string; // 备注
  status: number; // 状态，参见 CommonStatusEnum 枚举
  graph: string; // 工作流图 JSON 字符串
  createTime: Date; // 创建时间
}

/** AI 工作流图校验 Request VO */
export interface AiWorkflowValidateReqVO {
  graph: string; // 工作流图 JSON 字符串，可未保存
}

/** AI 工作流图校验错误：nodeId、edgeId 为空表示整图问题 */
export interface AiWorkflowGraphError {
  nodeId?: null | string; // 出错的节点编号
  edgeId?: null | string; // 出错的连线编号
  field?: null | string; // 出错的字段：节点 data.config 内的配置路径，或连线的 source、target
  message: string; // 错误信息
}

/** AI 工作流图校验 Response VO */
export interface AiWorkflowValidateRespVO {
  valid: boolean; // 是否通过
  errors: AiWorkflowGraphError[]; // 错误列表，通过时为空数组
}

/** 查询 AI 工作流分页 */
export function getWorkflowPage(params: AiWorkflowPageReqVO) {
  return requestClient.get<PageResult<AiWorkflowRespVO>>('/ai1/workflow/page', {
    params,
  });
}

/** 查询 AI 工作流：编号来自路由参数时保持原样，不转 Number */
export function getWorkflow(id: number | string) {
  return requestClient.get<AiWorkflowRespVO>('/ai1/workflow/get', {
    params: { id },
  });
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
export function deleteWorkflow(id: number | string) {
  return requestClient.delete<boolean>('/ai1/workflow/delete', {
    params: { id },
  });
}

/** 校验 AI 工作流图（可未保存），返回 { valid, errors }；需要新增或修改权限 */
export function validateWorkflow(data: AiWorkflowValidateReqVO) {
  return requestClient.post<AiWorkflowValidateRespVO>(
    '/ai1/workflow/validate',
    data,
  );
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiWorkflowApi {
  /** 工作流 */
  export interface Workflow {
    id?: number; // 编号
    name: string; // 工作流名称
    code: string; // 工作流标识
    graph: string; // 工作流图 JSON 字符串
    remark?: string; // 备注
    status: number; // 状态
    createTime?: Date; // 创建时间
  }

  /** 工作流图校验错误；nodeId、edgeId 为空表示整图问题 */
  export interface GraphError {
    nodeId?: null | string; // 出错的节点编号
    edgeId?: null | string; // 出错的连线编号
    field?: null | string; // 出错的字段：节点 data.config 内的配置路径，或连线的 source、target
    message: string; // 错误信息
  }

  /** 工作流图校验结果 */
  export interface ValidateResult {
    valid: boolean; // 是否通过
    errors: GraphError[]; // 错误列表，通过时为空数组
  }
}

/** 查询工作流分页 */
export function getWorkflowPage(params: PageParam) {
  return requestClient.get<PageResult<AiWorkflowApi.Workflow>>(
    '/ai1/workflow/page',
    { params },
  );
}

/** 查询工作流详情；编号来自路由参数时保持原样，不转 Number */
export function getWorkflow(id: number | string) {
  return requestClient.get<AiWorkflowApi.Workflow>('/ai1/workflow/get', {
    params: { id },
  });
}

/** 新增工作流 */
export function createWorkflow(data: AiWorkflowApi.Workflow) {
  return requestClient.post('/ai1/workflow/create', data);
}

/** 修改工作流 */
export function updateWorkflow(data: AiWorkflowApi.Workflow) {
  return requestClient.put('/ai1/workflow/update', data);
}

/** 删除工作流 */
export function deleteWorkflow(id: number | string) {
  return requestClient.delete('/ai1/workflow/delete', { params: { id } });
}

/** 校验工作流图（可未保存），返回 { valid, errors }；需要新增或修改权限 */
export function validateWorkflow(data: { graph: string }) {
  return requestClient.post<AiWorkflowApi.ValidateResult>(
    '/ai1/workflow/validate',
    data,
  );
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 流程表达式分页 Request VO */
export interface BpmProcessExpressionPageReqVO extends PageParam {
  name?: string; // 表达式名字
  status?: number; // 表达式状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 流程表达式创建/修改 Request VO */
export interface BpmProcessExpressionSaveReqVO {
  id?: number; // 编号
  name: string; // 表达式名字
  status: number; // 表达式状态，参见 CommonStatusEnum 枚举
  expression: string; // 表达式
}

/** 流程表达式 Response VO */
export interface BpmProcessExpressionRespVO {
  id: number; // 编号
  name: string; // 表达式名字
  status: number; // 表达式状态，参见 CommonStatusEnum 枚举
  expression: string; // 表达式
  createTime?: Date; // 创建时间
}

/** 查询流程表达式分页 */
export function getProcessExpressionPage(params: BpmProcessExpressionPageReqVO) {
  return requestClient.get<PageResult<BpmProcessExpressionRespVO>>(
    '/bpm/process-expression/page',
    { params },
  );
}

/** 查询流程表达式 */
export function getProcessExpression(id: number) {
  return requestClient.get<BpmProcessExpressionRespVO>(
    `/bpm/process-expression/get?id=${id}`,
  );
}

/** 新增流程表达式 */
export function createProcessExpression(data: BpmProcessExpressionSaveReqVO) {
  return requestClient.post<number>('/bpm/process-expression/create', data);
}

/** 更新流程表达式 */
export function updateProcessExpression(data: BpmProcessExpressionSaveReqVO) {
  return requestClient.put<boolean>('/bpm/process-expression/update', data);
}

/** 删除流程表达式 */
export function deleteProcessExpression(id: number) {
  return requestClient.delete<boolean>(
    `/bpm/process-expression/delete?id=${id}`,
  );
}

/** 导出流程表达式 Excel（后端暂无 export-excel 接口，保留现有调用） */
export function exportProcessExpression(params: BpmProcessExpressionPageReqVO) {
  return requestClient.download('/bpm/process-expression/export-excel', {
    params,
  });
}

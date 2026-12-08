import type { PageParam, PageResult } from '@vben/request';

import type { UserSimpleBaseVO } from '#/api/bpm/model';

import { requestClient } from '#/api/request';

/** 流程任务分页 Request VO */
export interface BpmTaskPageReqVO extends PageParam {
  name?: string; // 流程任务名
  category?: string; // 流程分类
  processDefinitionKey?: string; // 流程定义的标识，精准匹配
  status?: number; // 审批状态，仅【已办】使用
  createTime?: string[]; // 创建时间
}

/** 流程任务所属的流程实例 */
export interface BpmTaskProcessInstance {
  id: string; // 流程实例编号
  name: string; // 流程实例名称
  createTime: Date; // 提交时间
  processDefinitionId: string; // 流程定义的编号
  summary?: {
    key: string;
    value: string;
  }[]; // 流程摘要，只有流程表单才有
  startUser?: UserSimpleBaseVO; // 发起人的用户信息
}

/** 流程任务 Response VO */
export interface BpmTaskRespVO {
  id: string; // 编号
  name: string; // 任务名字
  status: number; // 任务状态，参见 BpmTaskStatusEnum 枚举
  createTime: number; // 创建时间
  endTime: number; // 结束时间
  durationInMillis: number; // 持续时间
  reason: string; // 审批理由
  attachments?: string[]; // 审批附件
  signPicUrl?: string; // 签名图片
  ownerUser: any; // 负责人
  assigneeUser: any; // 处理人
  taskDefinitionKey: string; // 任务定义的标识
  processInstanceId: string; // 流程实例id
  processInstance: BpmTaskProcessInstance; // 流程实例
  parentTaskId: any; // 父任务id
  children: any; // 子任务
  formId: any; // 表单id
  formName: any; // 表单名称
  formConf: any; // 表单配置
  formFields: any; // 表单字段
  formVariables: any; // 表单变量
  buttonsSetting: any; // 按钮设置
  signEnable: any; // 签名设置
  reasonRequire: any; // 原因设置
  nodeType: any; // 节点类型
  revisionId?: string; // 退回修改的批次编号
}

/** 退回修改后，重新提交 Request VO */
export interface BpmTaskResubmitReqVO {
  taskId: string; // 任务编号
  revisionId: string; // 退回修改的批次编号，来自审批详情
  variables: Record<string, any>; // 修改的表单变量，只能包含退回目标节点可编辑的字段
}

/** 查询待办任务分页 */
export function getTaskTodoPage(params: BpmTaskPageReqVO) {
  return requestClient.get<PageResult<BpmTaskRespVO>>('/bpm/task/todo-page', {
    params,
  });
}

/** 查询退回修改中的任务分页（待我修改） */
export function getTaskRevisionPage(params: BpmTaskPageReqVO) {
  return requestClient.get<PageResult<BpmTaskRespVO>>(
    '/bpm/task/revision-page',
    { params },
  );
}

/** 退回修改后，重新提交 */
export function resubmitTask(data: BpmTaskResubmitReqVO) {
  return requestClient.put<boolean>('/bpm/task/resubmit', data);
}

/** 查询已办任务分页 */
export function getTaskDonePage(params: BpmTaskPageReqVO) {
  return requestClient.get<PageResult<BpmTaskRespVO>>('/bpm/task/done-page', {
    params,
  });
}

/** 查询任务管理分页 */
export function getTaskManagerPage(params: BpmTaskPageReqVO) {
  return requestClient.get<PageResult<BpmTaskRespVO>>(
    '/bpm/task/manager-page',
    { params },
  );
}

/** 审批任务（入参见后端 BpmTaskApproveReqVO） */
export function approveTask(data: any) {
  return requestClient.put<boolean>('/bpm/task/approve', data);
}

/** 驳回任务（入参见后端 BpmTaskRejectReqVO） */
export function rejectTask(data: any) {
  return requestClient.put<boolean>('/bpm/task/reject', data);
}

/** 根据流程实例编号查询任务列表 */
export function getTaskListByProcessInstanceId(processInstanceId: string) {
  return requestClient.get<BpmTaskRespVO[]>(
    `/bpm/task/list-by-process-instance-id?processInstanceId=${processInstanceId}`,
  );
}

/** 获取所有可退回的节点（后端只返回 name、taskDefinitionKey） */
export function getTaskListByReturn(id: string) {
  return requestClient.get<Pick<BpmTaskRespVO, 'name' | 'taskDefinitionKey'>[]>(
    `/bpm/task/list-by-return?id=${id}`,
  );
}

/** 退回任务（入参见后端 BpmTaskReturnReqVO） */
export function returnTask(data: any) {
  return requestClient.put<boolean>('/bpm/task/return', data);
}

/** 委派任务（入参见后端 BpmTaskDelegateReqVO） */
export function delegateTask(data: any) {
  return requestClient.put<boolean>('/bpm/task/delegate', data);
}

/** 转派任务（入参见后端 BpmTaskTransferReqVO） */
export function transferTask(data: any) {
  return requestClient.put<boolean>('/bpm/task/transfer', data);
}

/** 加签任务（入参见后端 BpmTaskSignCreateReqVO） */
export function createSignTask(data: any) {
  return requestClient.put<boolean>('/bpm/task/create-sign', data);
}

/** 减签任务（入参见后端 BpmTaskSignDeleteReqVO；沿用现有传参方式） */
export function deleteSignTask(data: any) {
  return requestClient.delete<boolean>('/bpm/task/delete-sign', data);
}

/** 抄送任务（入参见后端 BpmTaskCopyReqVO） */
export function copyTask(data: any) {
  return requestClient.put<boolean>('/bpm/task/copy', data);
}

/** 获取加签任务列表 */
export function getTaskListByParentTaskId(parentTaskId: string) {
  return requestClient.get<BpmTaskRespVO[]>(
    `/bpm/task/list-by-parent-task-id?parentTaskId=${parentTaskId}`,
  );
}

/** 撤回任务 */
export function withdrawTask(taskId: string) {
  return requestClient.put<boolean>('/bpm/task/withdraw', null, {
    params: { taskId },
  });
}

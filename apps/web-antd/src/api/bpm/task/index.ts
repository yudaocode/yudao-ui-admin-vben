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

/** 通过任务 Request VO */
export interface BpmTaskApproveReqVO {
  id: string; // 任务编号
  reason?: string; // 审批意见
  signPicUrl?: string; // 签名
  attachments?: string[]; // 附件
  variables?: Record<string, any>; // 变量实例（动态表单）
  nextAssignees?: Record<string, number[]>; // 下一个节点审批人
  revisionId?: string; // 退回修改的批次编号，任务退回修改过时必须传递
}

/** 不通过任务 Request VO */
export interface BpmTaskRejectReqVO {
  id: string; // 任务编号
  reason: string; // 审批意见
  attachments?: string[]; // 附件
  revisionId?: string; // 退回修改的批次编号，任务退回修改过时必须传递
}

/** 退回任务 Request VO */
export interface BpmTaskReturnReqVO {
  id: string; // 任务编号
  targetTaskDefinitionKey: string; // 退回到的任务 Key
  reason: string; // 退回意见
}

/** 委派任务 Request VO */
export interface BpmTaskDelegateReqVO {
  id: string; // 任务编号
  delegateUserId: number; // 被委派人编号
  reason: string; // 委派原因
}

/** 转派任务 Request VO */
export interface BpmTaskTransferReqVO {
  id: string; // 任务编号
  assigneeUserId: number; // 新审批人的用户编号
  reason: string; // 转办原因
}

/** 加签任务 Request VO */
export interface BpmTaskSignCreateReqVO {
  id: string; // 需要加签的任务编号
  userIds: number[]; // 加签的用户编号
  type: string; // 加签类型，参见 BpmTaskSignTypeEnum 枚举
  reason: string; // 加签原因
}

/** 减签任务 Request VO */
export interface BpmTaskSignDeleteReqVO {
  id: string; // 被减签的任务编号
  reason: string; // 减签原因
}

/** 抄送任务 Request VO */
export interface BpmTaskCopyReqVO {
  id: string; // 任务编号
  copyUserIds: number[]; // 抄送的用户编号数组
  reason?: string; // 抄送意见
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

/** 退回修改后重新提交 */
export function resubmitTask(data: BpmTaskResubmitReqVO) {
  return requestClient.put<boolean>('/bpm/task/resubmit', data);
}

/** 查询已办任务分页 */
export function getTaskDonePage(params: BpmTaskPageReqVO) {
  return requestClient.get<PageResult<BpmTaskRespVO>>('/bpm/task/done-page', {
    params,
  });
}

/** 查询全部任务分页 */
export function getTaskManagerPage(params: BpmTaskPageReqVO) {
  return requestClient.get<PageResult<BpmTaskRespVO>>(
    '/bpm/task/manager-page',
    { params },
  );
}

/** 通过任务 */
export function approveTask(data: BpmTaskApproveReqVO) {
  return requestClient.put<boolean>('/bpm/task/approve', data);
}

/** 不通过任务 */
export function rejectTask(data: BpmTaskRejectReqVO) {
  return requestClient.put<boolean>('/bpm/task/reject', data);
}

/** 查询指定流程实例的任务列表 */
export function getTaskListByProcessInstanceId(processInstanceId: string) {
  return requestClient.get<BpmTaskRespVO[]>(
    `/bpm/task/list-by-process-instance-id?processInstanceId=${processInstanceId}`,
  );
}

/** 查询所有可退回的节点（后端只返回 name、taskDefinitionKey） */
export function getTaskListByReturn(id: string) {
  return requestClient.get<BpmTaskRespVO[]>(
    `/bpm/task/list-by-return?id=${id}`,
  );
}

/** 退回任务 */
export function returnTask(data: BpmTaskReturnReqVO) {
  return requestClient.put<boolean>('/bpm/task/return', data);
}

/** 委派任务 */
export function delegateTask(data: BpmTaskDelegateReqVO) {
  return requestClient.put<boolean>('/bpm/task/delegate', data);
}

/** 转派任务 */
export function transferTask(data: BpmTaskTransferReqVO) {
  return requestClient.put<boolean>('/bpm/task/transfer', data);
}

/** 加签任务 */
export function createSignTask(data: BpmTaskSignCreateReqVO) {
  return requestClient.put<boolean>('/bpm/task/create-sign', data);
}

/** 减签任务（入参见后端 BpmTaskSignDeleteReqVO；沿用现有传参方式） */
export function deleteSignTask(data: any) {
  return requestClient.delete<boolean>('/bpm/task/delete-sign', data);
}

/** 抄送任务 */
export function copyTask(data: BpmTaskCopyReqVO) {
  return requestClient.put<boolean>('/bpm/task/copy', data);
}

/** 查询指定父级任务的子任务列表 */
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

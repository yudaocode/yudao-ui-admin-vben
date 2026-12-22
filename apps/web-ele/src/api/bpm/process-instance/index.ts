import type {
  BpmCandidateStrategyEnum,
  BpmNodeTypeEnum,
} from '@vben/constants';
import type { PageParam, PageResult } from '@vben/request';

import type { BpmProcessDefinitionRespVO } from '#/api/bpm/definition';
import type { UserSimpleBaseVO } from '#/api/bpm/model';
import type { BpmTaskRespVO } from '#/api/bpm/task';

import { requestClient } from '#/api/request';

/** 流程实例分页 Request VO */
export interface BpmProcessInstancePageReqVO extends PageParam {
  name?: string; // 流程名称
  processDefinitionKey?: string; // 流程定义的标识
  status?: number; // 流程实例的状态，参见 BpmProcessInstanceStatusEnum 枚举
  category?: string; // 流程分类
  createTime?: string[]; // 创建时间
  endTime?: string[]; // 结束时间
  startUserId?: number; // 发起用户编号
  formFieldsParams?: string; // 动态表单字段查询 JSON 字符串
}

/** 流程实例的任务 */
export interface BpmProcessInstanceTask {
  id: string; // 任务编号
  name: string; // 任务名称
  assignee?: number; // 任务分配人编号
  assigneeUser?: UserSimpleBaseVO; // 任务分配人
}

/** 流程摘要项 */
export interface BpmProcessInstanceSummary {
  key: string; // 表单字段标题
  value: string; // 表单字段值
}

/** 流程实例 Response VO */
export interface BpmProcessInstanceRespVO {
  id: string; // 流程实例的编号
  name: string; // 流程名称
  summary?: BpmProcessInstanceSummary[]; // 流程摘要
  category: string; // 流程分类
  categoryName?: string; // 流程分类名称
  status: number; // 流程实例的状态，参见 BpmProcessInstanceStatusEnum 枚举
  startTime?: Date; // 发起时间
  endTime: Date; // 结束时间
  durationInMillis?: number; // 持续时间
  formVariables: Record<string, any>; // 提交的表单值
  businessKey: string; // 业务的唯一标识
  startUser?: UserSimpleBaseVO; // 发起流程的用户
  processDefinitionId: string; // 流程定义的编号
  processDefinition?: BpmProcessDefinitionRespVO; // 流程定义
  tasks?: BpmProcessInstanceTask[]; // 当前审批中的任务
}

/** 新增流程实例 Request VO */
export interface BpmProcessInstanceCreateReqVO {
  processDefinitionId: string; // 流程定义的编号
  variables?: Record<string, any>; // 变量实例（动态表单）
  startUserSelectAssignees?: Record<string, number[]>; // 发起人自选审批人 Map
}

/** 取消流程实例 Request VO */
export interface BpmProcessInstanceCancelReqVO {
  id: string; // 流程实例的编号
  reason: string; // 取消原因
}

/** 审批详情 Request VO */
export interface BpmApprovalDetailReqVO {
  processDefinitionId?: string; // 流程定义的编号
  processVariablesStr?: string; // 流程变量
  processInstanceId?: string; // 流程实例的编号
  activityId?: string; // 流程活动编号
  taskId?: string; // 流程任务编号
}

/** 审批详情的节点的任务 */
export interface BpmApprovalDetailActivityNodeTask {
  id: string; // 任务编号
  owner?: number; // 任务所属人编号
  ownerUser: UserSimpleBaseVO; // 任务所属人
  assignee?: number; // 任务分配人编号
  assigneeUser: UserSimpleBaseVO; // 任务分配人
  revisionTargetNode?: string; // 退回修改的目标节点
  revisionTargetNodeName?: string; // 退回修改的目标节点名称
  revisionAssignee?: number; // 退回修改的处理人编号
  revisionAssigneeUser?: UserSimpleBaseVO; // 退回修改的处理人
  status: number; // 任务状态，参见 BpmTaskStatusEnum 枚举
  reason: string; // 审批意见
  signPicUrl: string; // 签名
  attachments?: string[]; // 审批附件
}

/** 审批详情的节点信息 */
export interface BpmApprovalDetailActivityNode {
  id: string; // 节点编号
  name: string; // 节点名称
  nodeType: BpmNodeTypeEnum; // 节点类型，参见 BpmSimpleModelNodeTypeEnum 枚举
  status: number; // 节点状态，参见 BpmTaskStatusEnum 枚举
  startTime?: Date; // 节点的开始时间
  endTime?: Date; // 节点的结束时间
  tasks: BpmApprovalDetailActivityNodeTask[]; // 审批节点的任务信息
  candidateStrategy?: BpmCandidateStrategyEnum; // 候选人策略，参见 BpmTaskCandidateStrategyEnum 枚举
  candidateUserIds?: number[]; // 候选人用户编号数组
  candidateUsers?: UserSimpleBaseVO[]; // 候选人用户列表
  processInstanceId?: string; // 子流程的流程实例编号
}

/** 审批详情 Response VO */
export interface BpmApprovalDetailRespVO {
  status: number; // 流程实例的状态，参见 BpmProcessInstanceStatusEnum 枚举
  activityNodes: BpmApprovalDetailActivityNode[]; // 活动节点列表
  formFieldsPermission: Record<string, string>; // 表单字段权限
  todoTask: BpmTaskRespVO; // 待办任务
  revisionTaskId?: string; // 退回修改中的任务编号，当前用户是修改人时返回
  revisionId?: string; // 退回修改的批次编号，重新提交时传递
  processDefinition: BpmProcessDefinitionRespVO; // 流程定义
  processInstance: BpmProcessInstanceRespVO; // 流程实例
}

/** 流程实例的 BPMN 视图 Response VO */
export interface BpmProcessInstanceBpmnModelViewRespVO {
  processInstance: BpmProcessInstanceRespVO; // 流程实例
  tasks: BpmTaskRespVO[]; // 任务列表
  bpmnXml: string; // BPMN XML
  simpleModel?: Record<string, any>; // SIMPLE 模型
  unfinishedTaskActivityIds: string[]; // 进行中的活动节点编号集合
  finishedTaskActivityIds: string[]; // 已经完成的活动节点编号集合
  finishedSequenceFlowActivityIds: string[]; // 已经完成的连线节点编号集合
  rejectedTaskActivityIds: string[]; // 已经拒绝的活动节点编号集合
}

/** 抄送流程实例分页 Request VO */
export interface BpmProcessInstanceCopyPageReqVO extends PageParam {
  processInstanceName?: string; // 流程名称
  createTime?: string[]; // 抄送时间
}

/** 抄送流程实例 Response VO */
export interface BpmProcessInstanceCopyRespVO {
  id: number; // 抄送主键
  startUser: UserSimpleBaseVO; // 发起人
  processInstanceId: string; // 流程实例编号
  processInstanceName: string; // 流程实例的名称
  processInstanceStartTime: Date; // 流程实例的发起时间
  activityId: string; // 流程活动的编号
  activityName: string; // 流程活动的名字
  taskId: string; // 流程任务的编号
  reason: string; // 抄送意见
  createUser: UserSimpleBaseVO; // 抄送人
  createTime: Date; // 抄送时间
  summary: BpmProcessInstanceSummary[]; // 流程摘要
}

/** 流程实例打印数据的任务 */
export interface BpmProcessPrintDataTask {
  id: string; // 任务编号
  name: string; // 任务名称
  signPicUrl?: string; // 签名
  description: string; // 任务描述，由后端拼接
}

/** 流程实例打印数据 Response VO */
export interface BpmProcessPrintDataRespVO {
  processInstance: BpmProcessInstanceRespVO; // 流程实例
  printTemplateEnable: boolean; // 是否开启自定义打印模板
  printTemplateHtml?: string; // 自定义打印模板 HTML
  tasks: BpmProcessPrintDataTask[]; // 任务列表
}

/** 查询我的流程实例分页 */
export function getProcessInstanceMyPage(params: BpmProcessInstancePageReqVO) {
  return requestClient.get<PageResult<BpmProcessInstanceRespVO>>(
    '/bpm/process-instance/my-page',
    { params },
  );
}

/** 查询管理流程实例分页 */
export function getProcessInstanceManagerPage(
  params: BpmProcessInstancePageReqVO,
) {
  return requestClient.get<PageResult<BpmProcessInstanceRespVO>>(
    '/bpm/process-instance/manager-page',
    { params },
  );
}

/** 发起流程实例 */
export function createProcessInstance(data: BpmProcessInstanceCreateReqVO) {
  return requestClient.post<string>('/bpm/process-instance/create', data);
}

/** 发起人取消流程实例 */
export function cancelProcessInstanceByStartUser(id: string, reason: string) {
  const data: BpmProcessInstanceCancelReqVO = { id, reason };
  return requestClient.delete<boolean>(
    '/bpm/process-instance/cancel-by-start-user',
    { data },
  );
}

/** 管理员取消流程实例 */
export function cancelProcessInstanceByAdmin(id: string, reason: string) {
  const data: BpmProcessInstanceCancelReqVO = { id, reason };
  return requestClient.delete<boolean>(
    '/bpm/process-instance/cancel-by-admin',
    { data },
  );
}

/** 查询流程实例 */
export function getProcessInstance(id: string) {
  return requestClient.get<BpmProcessInstanceRespVO | null>(
    `/bpm/process-instance/get?id=${id}`,
  );
}

/** 查询抄送流程分页 */
export function getProcessInstanceCopyPage(
  params: BpmProcessInstanceCopyPageReqVO,
) {
  return requestClient.get<PageResult<BpmProcessInstanceCopyRespVO>>(
    '/bpm/process-instance/copy/page',
    { params },
  );
}

/** 查询审批详情 */
export function getApprovalDetail(params: BpmApprovalDetailReqVO) {
  return requestClient.get<BpmApprovalDetailRespVO>(
    '/bpm/process-instance/get-approval-detail',
    { params },
  );
}

/** 查询下一个执行的流程节点 */
export function getNextApprovalNodes(params: BpmApprovalDetailReqVO) {
  return requestClient.get<BpmApprovalDetailActivityNode[]>(
    '/bpm/process-instance/get-next-approval-nodes',
    { params },
  );
}

/** 查询流程实例的 BPMN 模型视图 */
export function getProcessInstanceBpmnModelView(id: string) {
  return requestClient.get<BpmProcessInstanceBpmnModelViewRespVO>(
    `/bpm/process-instance/get-bpmn-model-view?id=${id}`,
  );
}

/** 查询流程实例的打印数据 */
export function getProcessInstancePrintData(id: string) {
  return requestClient.get<BpmProcessPrintDataRespVO>(
    `/bpm/process-instance/get-print-data?processInstanceId=${id}`,
  );
}

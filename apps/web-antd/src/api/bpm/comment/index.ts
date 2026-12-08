import type { UserSimpleBaseVO } from '#/api/bpm/model';

import { requestClient } from '#/api/request';

/** 流程评论关联的任务 */
export interface BpmCommentTask {
  id: string; // 任务编号
  name: string; // 任务名称
  taskDefinitionKey: string; // 任务定义的标识
}

/** 流程评论 Response VO */
export interface BpmCommentRespVO {
  id: string; // 评论编号
  taskId?: string; // 任务编号
  task?: BpmCommentTask; // 任务信息
  processInstanceId: string; // 流程实例编号
  type: string; // 评论类型
  message: string; // 评论内容
  createTime: string; // 创建时间
  user?: UserSimpleBaseVO; // 评论人
}

/** 创建流程评论 Request VO */
export interface BpmCommentCreateReqVO {
  taskId: string; // 任务编号
  message: string; // 评论内容
}

/** 获得指定流程实例的评论列表 */
export function getCommentListByProcessInstanceId(processInstanceId: string) {
  return requestClient.get<BpmCommentRespVO[]>(
    '/bpm/comment/list-by-process-instance-id',
    { params: { processInstanceId } },
  );
}

/** 创建流程评论 */
export function createComment(taskId: string, message: string) {
  const data: BpmCommentCreateReqVO = { taskId, message };
  return requestClient.post<boolean>('/bpm/comment/create', data);
}

import type { AiWorkflowRunRespVO } from '#/api/ai1/workflow/run';
import type { WorkflowGraph } from '#/views/ai1/workflow/utils';

/** 运行抽屉的打开参数 */
export interface WorkflowRunDrawerData {
  mode: 'debug' | 'run'; // debug 运行当前画布（可未保存修改）；run 运行已保存的定义
  graph: any; // debug 为当前画布图；run 为已保存的图，仅用于读取开始节点参数
  getGraph?: () => WorkflowGraph; // debug 时每次点击运行前读取最新画布
  beforeRun?: (graph: WorkflowGraph) => Promise<boolean>; // debug 运行前的完整校验；返回 false 时不运行
  workflowId: number | string; // 工作流编号；新建未保存的工作流需先保存
  workflowName?: string; // run 时展示在抽屉标题中
  onChange?: (
    run: AiWorkflowRunRespVO | undefined,
    statusMap: Record<string, number>,
  ) => void; // 每次轮询结果，用于画布节点着色；切换运行时 run 为空
}

/** 运行记录弹窗的打开参数 */
export interface WorkflowRunRecordData {
  workflowId?: number | string; // 工作流编号；为空时查看全部（工作流管理）
  workflowName?: string; // 工作流名称，展示在标题中
}

/** 运行详情弹窗的打开参数 */
export interface WorkflowRunDetailData {
  runId: number | string; // 运行编号
}

/** 单节点试跑弹窗的打开参数 */
export interface WorkflowNodeDebugData {
  workflowId: number | string; // 工作流编号，工作流需已保存
  graph: WorkflowGraph; // 当前画布图，可未保存修改
  nodeId: string; // 试跑的节点编号
}

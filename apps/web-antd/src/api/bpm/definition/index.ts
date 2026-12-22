import type { PageParam, PageResult } from '@vben/request';

import type { UserSimpleBaseVO } from '#/api/bpm/model';

import { requestClient } from '#/api/request';

/** 流程定义分页 Request VO */
export interface BpmProcessDefinitionPageReqVO extends PageParam {
  key?: string; // 流程标识
}

/** 流程定义 Response VO */
export interface BpmProcessDefinitionRespVO {
  id: string; // 编号
  key?: string; // 流程标识
  version: number; // 版本
  name: string; // 流程名称
  category: string; // 流程分类
  categoryName?: string; // 流程分类名字
  description: string; // 流程描述
  icon?: string; // 流程图标
  deploymentTime: Date; // 部署时间
  suspensionState: number; // 中断状态，参见 Flowable SuspensionState 枚举
  modelType: number; // 流程模型的类型，参见 BpmModelTypeEnum 枚举
  modelId: string; // 流程模型的编号
  formType?: number; // 表单类型，参见 BpmModelFormTypeEnum 枚举
  formId?: number; // 表单编号
  formName?: string; // 表单名字
  formConf?: string; // 表单的配置，JSON 字符串；表单类型为 BpmModelFormTypeEnum.NORMAL 时非空
  formFields?: string[]; // 表单项的数组
  formCustomCreatePath?: string; // 自定义表单的提交路径
  formCustomViewPath?: string; // 自定义表单的查看路径
  bpmnXml?: string; // BPMN XML
  simpleModel?: string; // SIMPLE 设计器模型数据，JSON 格式
  sort?: number; // 排序值
  startUsers?: UserSimpleBaseVO[]; // 可发起的用户
}

/** 查询流程定义 */
export function getProcessDefinition(id?: string, key?: string) {
  return requestClient.get<BpmProcessDefinitionRespVO | null>(
    '/bpm/process-definition/get',
    {
      params: { id, key },
    },
  );
}

/** 查询流程定义分页 */
export function getProcessDefinitionPage(
  params: BpmProcessDefinitionPageReqVO,
) {
  return requestClient.get<PageResult<BpmProcessDefinitionRespVO>>(
    '/bpm/process-definition/page',
    { params },
  );
}

/** 查询流程定义列表 */
export function getProcessDefinitionList(params: { suspensionState: number }) {
  return requestClient.get<BpmProcessDefinitionRespVO[]>(
    '/bpm/process-definition/list',
    {
      params,
    },
  );
}

/** 查询流程定义精简列表（后端只返回 id、name、key） */
export function getSimpleProcessDefinitionList() {
  return requestClient.get<BpmProcessDefinitionRespVO[]>(
    '/bpm/process-definition/simple-list',
  );
}

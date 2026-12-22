import type { BpmProcessDefinitionRespVO } from '#/api/bpm/definition';

import { requestClient } from '#/api/request';

/** 用户精简信息 VO */
export interface UserSimpleBaseVO {
  id: number; // 用户编号
  nickname: string; // 用户昵称
  avatar?: string; // 用户头像
  deptId?: number; // 部门编号
  deptName?: string; // 部门名称
}

/** 部门精简信息 VO */
export interface DeptSimpleBaseVO {
  id: number; // 部门编号
  name: string; // 部门名称
}

/** 流程模型 Response VO */
export interface BpmModelRespVO {
  id: string; // 编号
  key: string; // 流程标识
  name: string; // 流程名称
  icon?: string; // 流程图标
  description: string; // 流程描述
  category: string; // 流程分类编码
  categoryName?: string; // 流程分类名字
  type?: number; // 流程类型，参见 BpmModelTypeEnum 枚举
  formName: string; // 表单名字
  formType: number; // 表单类型，参见 BpmModelFormTypeEnum 枚举
  formId: number; // 表单编号
  formCustomCreatePath: string; // 自定义表单的提交路径
  formCustomViewPath: string; // 自定义表单的查看路径
  visible?: boolean; // 是否可见
  startUserIds?: number[]; // 可发起用户编号数组
  startDeptIds?: number[]; // 可发起部门编号数组
  managerUserIds?: number[]; // 可管理用户编号数组
  sort?: number; // 排序值
  processDefinition: BpmProcessDefinitionRespVO; // 最新部署的流程定义
  createTime: Date; // 创建时间
  bpmnXml: string; // BPMN XML
  simpleModel?: Record<string, unknown>; // 仿钉钉流程设计模型对象
  startUsers?: UserSimpleBaseVO[]; // 可发起的用户数组
  startDepts?: DeptSimpleBaseVO[]; // 可发起的部门数组
}

/** 流程模型的元数据 VO */
export interface BpmModelMetaInfoVO {
  icon?: string; // 流程图标
  description?: string; // 流程描述
  type: number; // 流程类型，参见 BpmModelTypeEnum 枚举
  formType: number; // 表单类型，参见 BpmModelFormTypeEnum 枚举
  formId?: number; // 表单编号，在表单类型为 NORMAL 时必须非空
  formCustomCreatePath?: string; // 自定义表单的提交路径，在表单类型为 CUSTOM 时必须非空
  formCustomViewPath?: string; // 自定义表单的查看组件地址，在表单类型为 CUSTOM 时必须非空
  visible: boolean; // 是否可见
  startUserIds?: number[]; // 可发起用户编号数组
  startDeptIds?: number[]; // 可发起部门编号数组
  managerUserIds: number[]; // 可管理用户编号数组
  sort?: number; // 排序
  allowCancelRunningProcess?: boolean; // 允许撤销审批中的申请
  allowWithdrawTask?: boolean; // 允许审批人撤回任务
  processIdRule?: Record<string, any>; // 流程 ID 规则
  autoApprovalType?: number; // 自动去重类型
  titleSetting?: Record<string, any>; // 标题设置
  summarySetting?: Record<string, any>; // 摘要设置
  processBeforeTriggerSetting?: Record<string, any>; // 流程前置通知设置
  processAfterTriggerSetting?: Record<string, any>; // 流程后置通知设置
  taskBeforeTriggerSetting?: Record<string, any>; // 任务前置通知设置
  taskAfterTriggerSetting?: Record<string, any>; // 任务后置通知设置
  printTemplateSetting?: Record<string, any>; // 自定义打印模板设置
}

/** 流程模型创建/修改 Request VO（导出接口同样返回该结构） */
export interface BpmModelSaveReqVO extends BpmModelMetaInfoVO {
  id?: string; // 编号
  key: string; // 流程标识
  name: string; // 流程名称
  category?: string; // 流程分类
  bpmnXml?: string; // BPMN XML
  simpleModel?: Record<string, unknown>; // 仿钉钉流程设计模型对象
}

/** 流程模型更新状态 Request VO */
export interface BpmModelUpdateStateReqVO {
  id: string; // 编号
  state: number; // 状态，参见 Flowable SuspensionState 枚举
}

/** 流程模型更新 BPMN XML Request VO */
export interface BpmModeUpdateBpmnReqVO {
  id: string; // 流程编号
  bpmnXml: string; // BPMN XML
}

/** 模型分类信息 */
export interface ModelCategoryInfo {
  id: number; // 分类编号
  name: string; // 分类名
  modelList: BpmModelRespVO[]; // 分类下的流程模型
}

/** 查询流程模型列表 */
export function getModelList(name?: string) {
  return requestClient.get<BpmModelRespVO[]>('/bpm/model/list', {
    params: { name },
  });
}

/** 查询流程模型 */
export function getModel(id: string) {
  return requestClient.get<BpmModelRespVO>(`/bpm/model/get?id=${id}`);
}

/** 更新流程模型 */
export function updateModel(data: BpmModelSaveReqVO) {
  return requestClient.put<boolean>('/bpm/model/update', data);
}

/** 批量更新流程模型排序 */
export function updateModelSortBatch(ids: string[]) {
  const params = ids.join(',');
  return requestClient.put<boolean>(
    `/bpm/model/update-sort-batch?ids=${params}`,
  );
}

/** 更新流程模型的 BPMN XML */
export function updateModelBpmn(data: BpmModeUpdateBpmnReqVO) {
  return requestClient.put<boolean>('/bpm/model/update-bpmn', data);
}

/** 更新流程模型状态 */
export function updateModelState(id: string, state: number) {
  const data: BpmModelUpdateStateReqVO = {
    id,
    state,
  };
  return requestClient.put<boolean>('/bpm/model/update-state', data);
}

/** 新增流程模型 */
export function createModel(data: BpmModelSaveReqVO) {
  return requestClient.post<string>('/bpm/model/create', data);
}

/** 导入流程模型 */
export function importModel(file: File, key?: string, name?: string) {
  const formData = new FormData();
  formData.append('file', file);
  if (key) {
    formData.append('key', key);
  }
  if (name) {
    formData.append('name', name);
  }
  return requestClient.post<string>('/bpm/model/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

/** 导出流程模型 */
export function exportModel(id: string) {
  return requestClient.get<BpmModelSaveReqVO>(`/bpm/model/export?id=${id}`);
}

/** 删除流程模型 */
export function deleteModel(id: string) {
  return requestClient.delete<boolean>(`/bpm/model/delete?id=${id}`);
}

/** 部署流程模型 */
export function deployModel(id: string) {
  return requestClient.post<boolean>(`/bpm/model/deploy?id=${id}`);
}

/** 清理流程模型 */
export function cleanModel(id: string) {
  return requestClient.delete<boolean>(`/bpm/model/clean?id=${id}`);
}

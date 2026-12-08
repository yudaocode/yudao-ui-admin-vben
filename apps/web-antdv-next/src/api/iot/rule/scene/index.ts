import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** IoT 场景联动的触发条件 */
export interface IotSceneRuleTriggerCondition {
  type: number; // 触发条件类型，参见 IotSceneRuleConditionTypeEnum 枚举
  productId?: number; // 产品编号
  deviceId?: number; // 设备编号
  identifier?: string; // 标识符（属性）
  operator?: string; // 操作符，参见 IotSceneRuleConditionOperatorEnum 枚举
  param?: string; // 参数，多个值用 "," 分隔
}

/** IoT 场景联动的触发器 */
export interface IotSceneRuleTrigger {
  type: number; // 场景事件类型，参见 IotSceneRuleTriggerTypeEnum 枚举
  productId?: number; // 产品编号
  deviceId?: number; // 设备编号
  identifier?: string; // 物模型标识符
  operator?: string; // 操作符，参见 IotSceneRuleConditionOperatorEnum 枚举
  value?: string; // 参数（属性值、在线状态），多个值用 "," 分隔
  cronExpression?: string; // CRON 表达式
  conditionGroups?: IotSceneRuleTriggerCondition[][]; // 触发条件分组的数组：分组之间「或」，组内条件「且」
}

/** IoT 场景联动的执行器 */
export interface IotSceneRuleAction {
  type: number; // 执行类型，参见 IotSceneRuleActionTypeEnum 枚举
  productId?: number; // 产品编号
  deviceId?: number; // 设备编号
  identifier?: string; // 标识符（服务）
  params?: string; // 请求参数
  alertConfigId?: number; // 告警配置编号
}

/** IoT 场景联动分页 Request VO */
export interface IotSceneRulePageReqVO extends PageParam {
  name?: string; // 场景名称
  description?: string; // 场景描述
  status?: number; // 场景状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** IoT 场景联动新增/修改 Request VO */
export interface IotSceneRuleSaveReqVO {
  id?: number; // 场景编号
  name: string; // 场景名称
  description?: string; // 场景描述
  status: number; // 场景状态，参见 CommonStatusEnum 枚举
  triggers: IotSceneRuleTrigger[]; // 触发器数组
  actions: IotSceneRuleAction[]; // 执行器数组
}

/** IoT 场景联动更新状态 Request VO */
export interface IotSceneRuleUpdateStatusReqVO {
  id: number; // 场景联动编号
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** IoT 场景联动 Response VO */
export interface IotSceneRuleRespVO {
  id: number; // 场景编号
  name: string; // 场景名称
  description?: string; // 场景描述
  status: number; // 场景状态
  triggers: IotSceneRuleTrigger[]; // 触发器数组
  actions: IotSceneRuleAction[]; // 执行器数组
  lastTriggerTime?: Date; // 最后触发时间
  createTime: Date; // 创建时间
}

/** 查询场景联动分页 */
export function getSceneRulePage(params: IotSceneRulePageReqVO) {
  return requestClient.get<PageResult<IotSceneRuleRespVO>>(
    '/iot/scene-rule/page',
    { params },
  );
}

/** 查询场景联动详情 */
export function getSceneRule(id: number) {
  return requestClient.get<IotSceneRuleRespVO>(`/iot/scene-rule/get?id=${id}`);
}

/** 新增场景联动 */
export function createSceneRule(data: IotSceneRuleSaveReqVO) {
  return requestClient.post<number>('/iot/scene-rule/create', data);
}

/** 修改场景联动 */
export function updateSceneRule(data: IotSceneRuleSaveReqVO) {
  return requestClient.put<boolean>('/iot/scene-rule/update', data);
}

/** 修改场景联动状态 */
export function updateSceneRuleStatus(id: number, status: number) {
  const data: IotSceneRuleUpdateStatusReqVO = { id, status };
  return requestClient.put<boolean>('/iot/scene-rule/update-status', data);
}

/** 删除场景联动 */
export function deleteSceneRule(id: number) {
  return requestClient.delete<boolean>(`/iot/scene-rule/delete?id=${id}`);
}

/** 获取场景联动精简列表 */
export function getSimpleSceneRuleList() {
  return requestClient.get<Pick<IotSceneRuleRespVO, 'id' | 'name'>[]>(
    '/iot/scene-rule/simple-list',
  );
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** IoT 数据流转规则分页 Request VO */
export interface IotDataRulePageReqVO extends PageParam {
  name?: string; // 数据流转规则名称
  status?: number; // 数据流转规则状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** IoT 数据流转规则的数据源配置 */
export interface IotDataRuleSourceConfig {
  method?: string; // 消息方法，参见 IotDeviceMessageMethodEnum 枚举的上行部分
  productId?: number; // 产品编号
  deviceId?: number; // 设备编号，为 0 时表示全部设备
  identifier?: string; // 标识符
}

/** IoT 数据流转规则新增/修改 Request VO */
export interface IotDataRuleSaveReqVO {
  id?: number; // 数据流转规则编号
  name: string; // 数据流转规则名称
  description?: string; // 数据流转规则描述
  status: number; // 数据流转规则状态，参见 CommonStatusEnum 枚举
  sourceConfigs: IotDataRuleSourceConfig[]; // 数据源配置数组
  sinkIds: number[]; // 数据目的编号数组
}

/** IoT 数据流转规则 Response VO */
export interface IotDataRuleRespVO {
  id: number; // 数据流转规则编号
  name: string; // 数据流转规则名称
  description?: string; // 数据流转规则描述
  status: number; // 数据流转规则状态，参见 CommonStatusEnum 枚举
  sourceConfigs: IotDataRuleSourceConfig[]; // 数据源配置数组
  sinkIds: number[]; // 数据目的编号数组
  createTime: Date; // 创建时间
}

/** 查询数据流转规则分页 */
export function getDataRulePage(params: IotDataRulePageReqVO) {
  return requestClient.get<PageResult<IotDataRuleRespVO>>(
    '/iot/data-rule/page',
    { params },
  );
}

/** 查询数据流转规则 */
export function getDataRule(id: number) {
  return requestClient.get<IotDataRuleRespVO>(`/iot/data-rule/get?id=${id}`);
}

/** 新增数据流转规则 */
export function createDataRule(data: IotDataRuleSaveReqVO) {
  return requestClient.post<number>('/iot/data-rule/create', data);
}

/** 更新数据流转规则 */
export function updateDataRule(data: IotDataRuleSaveReqVO) {
  return requestClient.put<boolean>('/iot/data-rule/update', data);
}

/** 删除数据流转规则 */
export function deleteDataRule(id: number) {
  return requestClient.delete<boolean>(`/iot/data-rule/delete?id=${id}`);
}

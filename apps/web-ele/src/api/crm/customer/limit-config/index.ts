import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 客户限制配置分页 Request VO */
export interface CrmCustomerLimitConfigPageReqVO extends PageParam {
  type?: number; // 规则类型，参见 CrmCustomerLimitConfigTypeEnum 枚举
}

/** 客户限制配置 Response VO */
export interface CrmCustomerLimitConfigRespVO {
  id: number; // 编号
  type: number; // 规则类型，参见 CrmCustomerLimitConfigTypeEnum 枚举
  userIds?: number[]; // 规则适用人群
  deptIds?: number[]; // 规则适用部门
  maxCount: number; // 数量上限
  dealCountEnabled?: boolean; // 成交客户是否占有拥有客户数
  users?: { id: number; nickname: string }[]; // 规则适用人群名称
  depts?: { id: number; name: string }[]; // 规则适用部门名称
  createTime: Date; // 创建时间
}

/** 客户限制配置新增/修改 Request VO */
export interface CrmCustomerLimitConfigSaveReqVO {
  id?: number; // 编号
  type: number; // 规则类型，参见 CrmCustomerLimitConfigTypeEnum 枚举
  userIds?: number[]; // 规则适用人群
  deptIds?: number[]; // 规则适用部门
  maxCount: number; // 数量上限
  dealCountEnabled?: boolean; // 成交客户是否占有拥有客户数（当 type = 1 时）
}

/** 客户限制配置类型 */
export enum LimitConfType {
  /** 拥有客户数限制 */
  CUSTOMER_QUANTITY_LIMIT = 1,
  /** 锁定客户数限制 */
  CUSTOMER_LOCK_LIMIT = 2,
}

/** 查询客户限制配置分页 */
export function getCustomerLimitConfigPage(
  params: CrmCustomerLimitConfigPageReqVO,
) {
  return requestClient.get<PageResult<CrmCustomerLimitConfigRespVO>>(
    '/crm/customer-limit-config/page',
    { params },
  );
}

/** 查询客户限制配置 */
export function getCustomerLimitConfig(id: number) {
  return requestClient.get<CrmCustomerLimitConfigRespVO>(
    `/crm/customer-limit-config/get?id=${id}`,
  );
}

/** 新增客户限制配置 */
export function createCustomerLimitConfig(
  data: CrmCustomerLimitConfigSaveReqVO,
) {
  return requestClient.post<number>('/crm/customer-limit-config/create', data);
}

/** 更新客户限制配置 */
export function updateCustomerLimitConfig(
  data: CrmCustomerLimitConfigSaveReqVO,
) {
  return requestClient.put<boolean>('/crm/customer-limit-config/update', data);
}

/** 删除客户限制配置 */
export function deleteCustomerLimitConfig(id: number) {
  return requestClient.delete<boolean>(
    `/crm/customer-limit-config/delete?id=${id}`,
  );
}

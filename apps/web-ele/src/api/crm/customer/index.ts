import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** CRM 客户分页 Request VO */
export interface CrmCustomerPageReqVO extends PageParam {
  name?: string; // 客户名称
  mobile?: string; // 手机
  industryId?: number; // 所属行业
  level?: number; // 客户等级
  source?: number; // 客户来源
  sceneType?: number; // 场景类型，参见 CrmSceneTypeEnum 枚举
  pool?: boolean; // 是否为公海数据
  contactStatus?: number; // 联系状态
  followUpStatus?: boolean; // 跟进状态
}

/** CRM 客户 Response VO */
export interface CrmCustomerRespVO {
  id: number; // 编号
  name: string; // 客户名称
  followUpStatus: boolean; // 跟进状态
  contactLastTime?: Date; // 最后跟进时间
  contactLastContent?: string; // 最后跟进内容
  contactNextTime?: Date; // 下次联系时间
  ownerUserId?: number; // 负责人的用户编号
  ownerUserName?: string; // 负责人名字
  ownerUserDeptName?: string; // 负责人部门
  lockStatus: boolean; // 锁定状态
  dealStatus: boolean; // 成交状态
  mobile?: string; // 手机
  telephone?: string; // 电话
  qq?: string; // QQ
  wechat?: string; // wechat
  email?: string; // email
  areaId?: number; // 地区编号
  areaName?: string; // 地区名称
  detailAddress?: string; // 详细地址
  industryId: number; // 所属行业
  level: number; // 客户等级
  source: number; // 客户来源
  remark?: string; // 备注
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
  creator?: string; // 创建人
  creatorName?: string; // 创建人名字
  poolDay?: number; // 距离加入公海时间
}

/** CRM 客户新增/修改 Request VO */
export interface CrmCustomerSaveReqVO {
  id?: number; // 编号
  name: string; // 客户名称
  contactNextTime?: Date; // 下次联系时间
  ownerUserId: number; // 负责人的用户编号
  mobile?: string; // 手机
  telephone?: string; // 电话
  qq?: string; // QQ
  wechat?: string; // 微信
  email?: string; // 邮箱
  areaId?: number; // 地区编号
  detailAddress?: string; // 详细地址
  industryId?: number; // 所属行业
  level?: number; // 客户等级，参见 CrmCustomerLevelEnum 枚举
  source?: number; // 客户来源
  remark?: string; // 备注
}

/** CRM 客户转移 Request VO */
export interface CrmCustomerTransferReqVO {
  id: number; // 客户编号
  newOwnerUserId: number; // 新负责人的用户编号
  oldOwnerPermissionLevel?: number; // 老负责人加入团队后的权限级别
  toBizTypes?: number[]; // 同时转移
}

/** 客户导入 Request VO */
export interface CrmCustomerImportReqVO {
  file: File; // Excel 文件
  updateSupport: boolean; // 是否支持更新
  ownerUserId?: number; // 负责人
}

/** 客户导入 Response VO */
export interface CrmCustomerImportRespVO {
  createCustomerNames: string[]; // 创建成功的客户名数组
  updateCustomerNames: string[]; // 更新成功的客户名数组
  failureCustomerNames: Record<string, string>; // 导入失败的客户集合，key 为客户名，value 为失败原因
}

/** 查询客户列表 */
export function getCustomerPage(params: CrmCustomerPageReqVO) {
  return requestClient.get<PageResult<CrmCustomerRespVO>>(
    '/crm/customer/page',
    { params },
  );
}

/** 查询客户详情 */
export function getCustomer(id: number) {
  return requestClient.get<CrmCustomerRespVO>(`/crm/customer/get?id=${id}`);
}

/** 新增客户 */
export function createCustomer(data: CrmCustomerSaveReqVO) {
  return requestClient.post<number>('/crm/customer/create', data);
}

/** 修改客户 */
export function updateCustomer(data: CrmCustomerSaveReqVO) {
  return requestClient.put<boolean>('/crm/customer/update', data);
}

/** 删除客户 */
export function deleteCustomer(id: number) {
  return requestClient.delete<boolean>(`/crm/customer/delete?id=${id}`);
}

/** 导出客户 */
export function exportCustomer(params: CrmCustomerPageReqVO) {
  return requestClient.download('/crm/customer/export-excel', { params });
}

/** 下载客户导入模板 */
export function importCustomerTemplate() {
  return requestClient.download('/crm/customer/get-import-template');
}

/** 导入客户 */
export function importCustomer(data: CrmCustomerImportReqVO) {
  return requestClient.upload<CrmCustomerImportRespVO>(
    '/crm/customer/import',
    data,
  );
}

/** 获取客户精简信息列表 */
export function getCustomerSimpleList() {
  return requestClient.get<CrmCustomerRespVO[]>('/crm/customer/simple-list');
}

/** 客户转移 */
export function transferCustomer(data: CrmCustomerTransferReqVO) {
  return requestClient.put<boolean>('/crm/customer/transfer', data);
}

/** 锁定/解锁客户 */
export function lockCustomer(id: number, lockStatus: boolean) {
  return requestClient.put<boolean>('/crm/customer/lock', { id, lockStatus });
}

/** 领取公海客户 */
export function receiveCustomer(ids: number[]) {
  return requestClient.put<boolean>('/crm/customer/receive', {
    ids: ids.join(','),
  });
}

/** 分配公海给对应负责人 */
export function distributeCustomer(ids: number[], ownerUserId: number) {
  return requestClient.put<boolean>('/crm/customer/distribute', {
    ids,
    ownerUserId,
  });
}

/** 客户放入公海 */
export function putCustomerPool(id: number) {
  return requestClient.put<boolean>(`/crm/customer/put-pool?id=${id}`);
}

/** 更新客户的成交状态 */
export function updateCustomerDealStatus(id: number, dealStatus: boolean) {
  return requestClient.put<boolean>(
    `/crm/customer/update-deal-status?id=${id}&dealStatus=${dealStatus}`,
  );
}

/** 进入公海客户提醒的客户列表 */
export function getPutPoolRemindCustomerPage(params: CrmCustomerPageReqVO) {
  return requestClient.get<PageResult<CrmCustomerRespVO>>(
    '/crm/customer/put-pool-remind-page',
    { params },
  );
}

/** 获得待进入公海客户数量 */
export function getPutPoolRemindCustomerCount() {
  return requestClient.get<number>('/crm/customer/put-pool-remind-count');
}

/** 获得今日需联系客户数量 */
export function getTodayContactCustomerCount() {
  return requestClient.get<number>('/crm/customer/today-contact-count');
}

/** 获得分配给我、待跟进的线索数量的客户数量 */
export function getFollowCustomerCount() {
  return requestClient.get<number>('/crm/customer/follow-count');
}

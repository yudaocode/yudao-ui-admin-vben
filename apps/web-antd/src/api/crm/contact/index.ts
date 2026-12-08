import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** CRM 联系人分页 Request VO */
export interface CrmContactPageReqVO extends PageParam {
  name?: string; // 姓名
  customerId?: number; // 客户编号
  mobile?: string; // 手机号
  telephone?: string; // 电话
  email?: string; // 电子邮箱
  qq?: number; // QQ
  wechat?: string; // 微信
  sceneType?: number; // 场景类型，参见 CrmSceneTypeEnum 枚举
  businessId?: number; // 商机编号
}

/** CRM 联系人 Response VO */
export interface CrmContactRespVO {
  id: number; // 主键
  name?: string; // 联系人姓名
  customerId?: number; // 客户编号
  customerName?: string; // 客户名字
  contactLastTime?: Date; // 最后跟进时间
  contactLastContent?: string; // 最后跟进内容
  contactNextTime?: Date; // 下次联系时间
  ownerUserId?: number; // 负责人编号
  ownerUserName?: string; // 负责人名字
  ownerUserDeptName?: string; // 负责人部门
  mobile?: string; // 手机号
  telephone?: string; // 电话
  email?: string; // 电子邮箱
  qq?: number; // QQ
  wechat?: string; // 微信
  areaId?: number; // 地区编号
  areaName?: string; // 地区名
  detailAddress?: string; // 地址
  sex?: number; // 性别
  master?: boolean; // 是否关键决策人
  post?: string; // 职位
  parentId?: number; // 直属上级
  parentName?: string; // 直属上级名
  remark?: string; // 备注
  creator?: string; // 创建人
  creatorName?: string; // 创建人名字
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
}

/** CRM 联系人创建/更新 Request VO */
export interface CrmContactSaveReqVO {
  id?: number; // 主键
  name: string; // 姓名
  customerId: number; // 客户编号
  contactNextTime?: Date; // 下次联系时间
  ownerUserId: number; // 负责人用户编号
  mobile?: string; // 手机号
  telephone?: string; // 电话
  qq?: number; // QQ
  wechat?: string; // 微信
  email?: string; // 电子邮箱
  areaId?: number; // 地区编号
  detailAddress?: string; // 地址
  sex?: number; // 性别
  master?: boolean; // 是否关键决策人
  post?: string; // 职位
  parentId?: number; // 直属上级
  remark?: string; // 备注
  businessId?: number; // 关联商机 ID
}

/** CRM 联系人转移 Request VO */
export interface CrmContactTransferReqVO {
  id: number; // 联系人编号
  newOwnerUserId: number; // 新负责人的用户编号
  oldOwnerPermissionLevel?: number; // 老负责人加入团队后的权限级别
}

/** CRM 联系人商机 Request VO */
export interface CrmContactBusinessReqVO {
  contactId: number; // 联系人编号
  businessIds: number[]; // 商机编号数组
}

/** CRM 联系人商机 Request VO */
export interface CrmContactBusiness2ReqVO {
  businessId: number; // 商机编号
  contactIds: number[]; // 联系人编号数组
}

/** 查询联系人列表 */
export function getContactPage(params: CrmContactPageReqVO) {
  return requestClient.get<PageResult<CrmContactRespVO>>('/crm/contact/page', {
    params,
  });
}

/** 查询联系人列表，基于指定客户 */
export function getContactPageByCustomer(params: CrmContactPageReqVO) {
  return requestClient.get<PageResult<CrmContactRespVO>>(
    '/crm/contact/page-by-customer',
    { params },
  );
}

/** 查询联系人列表，基于指定商机 */
export function getContactPageByBusiness(params: CrmContactPageReqVO) {
  return requestClient.get<PageResult<CrmContactRespVO>>(
    '/crm/contact/page-by-business',
    { params },
  );
}

/** 查询联系人详情 */
export function getContact(id: number) {
  return requestClient.get<CrmContactRespVO>(`/crm/contact/get?id=${id}`);
}

/** 新增联系人 */
export function createContact(data: CrmContactSaveReqVO) {
  return requestClient.post<number>('/crm/contact/create', data);
}

/** 修改联系人 */
export function updateContact(data: CrmContactSaveReqVO) {
  return requestClient.put<boolean>('/crm/contact/update', data);
}

/** 删除联系人 */
export function deleteContact(id: number) {
  return requestClient.delete<boolean>(`/crm/contact/delete?id=${id}`);
}

/** 导出联系人 */
export function exportContact(params: CrmContactPageReqVO) {
  return requestClient.download('/crm/contact/export-excel', { params });
}

/** 获得联系人列表（精简） */
export function getSimpleContactList() {
  return requestClient.get<CrmContactRespVO[]>('/crm/contact/simple-all-list');
}

/** 获得联系人列表，基于指定客户 */
export function getContactListByCustomer(customerId: number) {
  return requestClient.get<CrmContactRespVO[]>(
    '/crm/contact/list-by-customer',
    { params: { customerId } },
  );
}

/** 批量新增联系人商机关联 */
export function createContactBusinessList(data: CrmContactBusinessReqVO) {
  return requestClient.post<boolean>('/crm/contact/create-business-list', data);
}

/** 批量新增商机联系人关联 */
export function createBusinessContactList(data: CrmContactBusiness2ReqVO) {
  return requestClient.post<boolean>(
    '/crm/contact/create-business-list2',
    data,
  );
}

/** 解除联系人商机关联 */
export function deleteContactBusinessList(data: CrmContactBusinessReqVO) {
  return requestClient.delete<boolean>('/crm/contact/delete-business-list', {
    data,
  });
}

/** 解除商机联系人关联 */
export function deleteBusinessContactList(data: CrmContactBusiness2ReqVO) {
  return requestClient.delete<boolean>('/crm/contact/delete-business-list2', {
    data,
  });
}

/** 联系人转移 */
export function transferContact(data: CrmContactTransferReqVO) {
  return requestClient.put<boolean>('/crm/contact/transfer', data);
}

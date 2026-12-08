import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 商机分页 Request VO */
export interface CrmBusinessPageReqVO extends PageParam {
  name?: string; // 商机名称
  customerId?: number; // 客户编号
  contactId?: number; // 联系人编号
  sceneType?: number; // 场景类型，参见 CrmSceneTypeEnum 枚举
}

/** CRM 商机 Response VO */
export interface CrmBusinessRespVO {
  id: number; // 编号
  name: string; // 商机名称
  customerId: number; // 客户编号
  customerName: string; // 客户名称
  followUpStatus: boolean; // 跟进状态
  contactLastTime?: Date; // 最后跟进时间
  contactNextTime?: Date; // 下次联系时间
  ownerUserId?: number; // 负责人的用户编号
  ownerUserName?: string; // 负责人名字
  ownerUserDeptName?: string; // 负责人部门
  statusTypeId: number; // 商机状态组编号
  statusTypeName: string; // 商机状组名字
  statusId: number; // 商机状态编号
  statusName: string; // 状态名称
  endStatus?: number;
  endRemark?: string;
  dealTime?: Date; // 预计成交日期
  totalProductPrice?: number; // 产品总金额
  discountPercent?: number; // 整单折扣
  totalPrice?: number; // 商机总金额
  remark?: string; // 备注
  creator?: string; // 创建人
  creatorName?: string; // 创建人名字
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
  products?: CrmBusinessProductRespVO[]; // 产品列表
}

/** 产品列表 */
export interface CrmBusinessProductRespVO {
  id: number; // 编号
  productId: number; // 产品编号
  productName: string; // 产品名称
  productNo: string; // 产品条码
  productUnit: number; // 产品单位
  productPrice: number; // 产品单价
  businessPrice: number; // 商机价格
  count: number; // 产品数量
  totalPrice: number; // 总计价格
}

/** CRM 商机创建/更新 Request VO */
export interface CrmBusinessSaveReqVO {
  id?: number; // 主键
  name: string; // 商机名称
  customerId: number; // 客户编号
  contactNextTime?: Date; // 下次联系时间
  ownerUserId: number; // 负责人用户编号
  statusTypeId: number; // 商机状态组编号
  dealTime?: Date; // 预计成交日期
  discountPercent: number; // 整单折扣
  remark?: string; // 备注
  contactId?: number; // 联系人编号
  products?: CrmBusinessProductSaveReqVO[]; // 产品列表
}

/** 产品列表 */
export interface CrmBusinessProductSaveReqVO {
  productId: number; // 产品编号
  productPrice: number; // 产品单价
  businessPrice: number; // 商机价格
  count: number; // 产品数量
}

/** 商机转移 Request VO */
export interface CrmBusinessTransferReqVO {
  id: number; // 商机编号
  newOwnerUserId: number; // 新负责人的用户编号
  oldOwnerPermissionLevel?: number; // 老负责人加入团队后的权限级别
}

/** CRM 商机更新状态 Request VO */
export interface CrmBusinessUpdateStatusReqVO {
  id: number; // 商机编号
  statusId?: number; // 状态编号
  endStatus?: number; // 结束状态，参见 CrmBusinessEndStatusEnum 枚举
}

/** 查询商机列表 */
export function getBusinessPage(params: CrmBusinessPageReqVO) {
  return requestClient.get<PageResult<CrmBusinessRespVO>>(
    '/crm/business/page',
    { params },
  );
}

/** 查询商机列表，基于指定客户 */
export function getBusinessPageByCustomer(params: CrmBusinessPageReqVO) {
  return requestClient.get<PageResult<CrmBusinessRespVO>>(
    '/crm/business/page-by-customer',
    { params },
  );
}

/** 查询商机详情 */
export function getBusiness(id: number) {
  return requestClient.get<CrmBusinessRespVO>(`/crm/business/get?id=${id}`);
}

/** 获得商机列表（精简） */
export function getSimpleBusinessList() {
  return requestClient.get<CrmBusinessRespVO[]>(
    '/crm/business/simple-all-list',
  );
}

/** 新增商机 */
export function createBusiness(data: CrmBusinessSaveReqVO) {
  return requestClient.post<number>('/crm/business/create', data);
}

/** 修改商机 */
export function updateBusiness(data: CrmBusinessSaveReqVO) {
  return requestClient.put<boolean>('/crm/business/update', data);
}

/** 修改商机状态 */
export function updateBusinessStatus(data: CrmBusinessUpdateStatusReqVO) {
  return requestClient.put<boolean>('/crm/business/update-status', data);
}

/** 删除商机 */
export function deleteBusiness(id: number) {
  return requestClient.delete<boolean>(`/crm/business/delete?id=${id}`);
}

/** 导出商机 */
export function exportBusiness(params: CrmBusinessPageReqVO) {
  return requestClient.download('/crm/business/export-excel', { params });
}

/** 联系人关联商机列表 */
export function getBusinessPageByContact(params: CrmBusinessPageReqVO) {
  return requestClient.get<PageResult<CrmBusinessRespVO>>(
    '/crm/business/page-by-contact',
    { params },
  );
}

/** 商机转移 */
export function transferBusiness(data: CrmBusinessTransferReqVO) {
  return requestClient.put<boolean>('/crm/business/transfer', data);
}

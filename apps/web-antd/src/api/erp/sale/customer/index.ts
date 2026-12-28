import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 客户分页 Request VO */
export interface ErpCustomerPageReqVO extends PageParam {
  name?: string; // 客户名称
  mobile?: string; // 手机号码
  telephone?: string; // 联系电话
}

/** ERP 客户 Response VO */
export interface ErpCustomerRespVO {
  id: number; // 客户编号
  name: string; // 客户名称
  contact?: string; // 联系人
  mobile?: string; // 手机号码
  telephone?: string; // 联系电话
  email?: string; // 电子邮箱
  fax?: string; // 传真
  remark?: string; // 备注
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  sort: number; // 排序
  taxNo?: string; // 纳税人识别号
  taxPercent?: number; // 税率
  bankName?: string; // 开户行
  bankAccount?: string; // 开户账号
  bankAddress?: string; // 开户地址
  createTime: Date; // 创建时间
}

/** ERP 客户新增/修改 Request VO */
export interface ErpCustomerSaveReqVO {
  id?: number; // 客户编号
  name: string; // 客户名称
  contact?: string; // 联系人
  mobile?: string; // 手机号码
  telephone?: string; // 联系电话
  email?: string; // 电子邮箱
  fax?: string; // 传真
  remark?: string; // 备注
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  sort: number; // 排序
  taxNo?: string; // 纳税人识别号
  taxPercent?: number; // 税率
  bankName?: string; // 开户行
  bankAccount?: string; // 开户账号
  bankAddress?: string; // 开户地址
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[]; // 创建成功的名称数组
  updateNames: string[]; // 更新成功的名称数组
  failureNames: Record<string, string>; // 导入失败集合，key 为名称，value 为失败原因
}

/** 查询客户分页 */
export function getCustomerPage(params: ErpCustomerPageReqVO) {
  return requestClient.get<PageResult<ErpCustomerRespVO>>(
    '/erp/customer/page',
    { params },
  );
}

/** 查询客户精简列表 */
export function getSimpleCustomerList(status?: number) {
  return requestClient.get<ErpCustomerRespVO[]>('/erp/customer/simple-list', {
    params: { status },
  });
}

/** 查询客户 */
export function getCustomer(id: number) {
  return requestClient.get<ErpCustomerRespVO>(`/erp/customer/get?id=${id}`);
}

/** 新增客户 */
export function createCustomer(data: ErpCustomerSaveReqVO) {
  return requestClient.post<number>('/erp/customer/create', data);
}

/** 更新客户 */
export function updateCustomer(data: ErpCustomerSaveReqVO) {
  return requestClient.put<boolean>('/erp/customer/update', data);
}

/** 删除客户 */
export function deleteCustomer(id: number) {
  return requestClient.delete<boolean>(`/erp/customer/delete?id=${id}`);
}

/** 导出客户 Excel */
export function exportCustomer(params: ErpCustomerPageReqVO) {
  return requestClient.download('/erp/customer/export-excel', { params });
}

/** 下载客户导入模板 */
export function importCustomerTemplate() {
  return requestClient.download('/erp/customer/get-import-template');
}

/** 导入客户 */
export function importCustomer(file: File, updateSupport: boolean) {
  return requestClient.upload<ErpImportRespVO>('/erp/customer/import', {
    file,
    updateSupport,
  });
}

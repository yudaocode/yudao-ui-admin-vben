import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 供应商分页 Request VO */
export interface ErpSupplierPageReqVO extends PageParam {
  name?: string; // 供应商名称
  mobile?: string; // 手机号码
  telephone?: string; // 联系电话
}

/** ERP 供应商 Response VO */
export interface ErpSupplierRespVO {
  id: number; // 供应商编号
  name: string; // 供应商名称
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

/** ERP 供应商新增/修改 Request VO */
export interface ErpSupplierSaveReqVO {
  id?: number; // 供应商编号
  name: string; // 供应商名称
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

/** 查询供应商分页 */
export function getSupplierPage(params: ErpSupplierPageReqVO) {
  return requestClient.get<PageResult<ErpSupplierRespVO>>(
    '/erp/supplier/page',
    { params },
  );
}

/** 查询供应商精简列表 */
export function getSimpleSupplierList(status?: number) {
  return requestClient.get<ErpSupplierRespVO[]>('/erp/supplier/simple-list', {
    params: { status },
  });
}

/** 查询供应商 */
export function getSupplier(id: number) {
  return requestClient.get<ErpSupplierRespVO>(`/erp/supplier/get?id=${id}`);
}

/** 新增供应商 */
export function createSupplier(data: ErpSupplierSaveReqVO) {
  return requestClient.post<number>('/erp/supplier/create', data);
}

/** 更新供应商 */
export function updateSupplier(data: ErpSupplierSaveReqVO) {
  return requestClient.put<boolean>('/erp/supplier/update', data);
}

/** 删除供应商 */
export function deleteSupplier(id: number) {
  return requestClient.delete<boolean>(`/erp/supplier/delete?id=${id}`);
}

/** 导出供应商 Excel */
export function exportSupplier(params: ErpSupplierPageReqVO) {
  return requestClient.download('/erp/supplier/export-excel', { params });
}

/** 下载供应商导入模板 */
export function importSupplierTemplate() {
  return requestClient.download('/erp/supplier/get-import-template');
}

/** 导入供应商 */
export function importSupplier(file: File, updateSupport: boolean) {
  return requestClient.upload<ErpImportRespVO>('/erp/supplier/import', {
    file,
    updateSupport,
  });
}

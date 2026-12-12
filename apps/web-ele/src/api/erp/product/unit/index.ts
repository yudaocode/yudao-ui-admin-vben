import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 产品单位分页 Request VO */
export interface ErpProductUnitPageReqVO extends PageParam {
  name?: string; // 单位名字
  status?: number; // 单位状态，参见 CommonStatusEnum 枚举
}

/** ERP 产品单位 Response VO */
export interface ErpProductUnitRespVO {
  id: number; // 单位编号
  name: string; // 单位名字
  status: number; // 单位状态，参见 CommonStatusEnum 枚举
  createTime: Date; // 创建时间
}

/** ERP 产品单位新增/修改 Request VO */
export interface ErpProductUnitSaveReqVO {
  id?: number; // 单位编号
  name: string; // 单位名字
  status: number; // 单位状态，参见 CommonStatusEnum 枚举
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[]; // 创建成功的名称数组
  updateNames: string[]; // 更新成功的名称数组
  failureNames: Record<string, string>; // 导入失败集合，key 为名称，value 为失败原因
}

/** 查询产品单位分页 */
export function getProductUnitPage(params: ErpProductUnitPageReqVO) {
  return requestClient.get<PageResult<ErpProductUnitRespVO>>(
    '/erp/product-unit/page',
    { params },
  );
}

/** 查询产品单位精简列表 */
export function getProductUnitSimpleList() {
  return requestClient.get<ErpProductUnitRespVO[]>(
    '/erp/product-unit/simple-list',
  );
}

/** 查询产品单位 */
export function getProductUnit(id: number) {
  return requestClient.get<ErpProductUnitRespVO>(
    `/erp/product-unit/get?id=${id}`,
  );
}

/** 新增产品单位 */
export function createProductUnit(data: ErpProductUnitSaveReqVO) {
  return requestClient.post<number>('/erp/product-unit/create', data);
}

/** 更新产品单位 */
export function updateProductUnit(data: ErpProductUnitSaveReqVO) {
  return requestClient.put<boolean>('/erp/product-unit/update', data);
}

/** 删除产品单位 */
export function deleteProductUnit(id: number) {
  return requestClient.delete<boolean>(`/erp/product-unit/delete?id=${id}`);
}

/** 导出产品单位 Excel */
export function exportProductUnit(params: ErpProductUnitPageReqVO) {
  return requestClient.download('/erp/product-unit/export-excel', { params });
}

/** 下载产品单位导入模板 */
export function importProductUnitTemplate() {
  return requestClient.download('/erp/product-unit/get-import-template');
}

/** 导入产品单位 */
export function importProductUnit(file: File, updateSupport: boolean) {
  return requestClient.upload<ErpImportRespVO>('/erp/product-unit/import', {
    file,
    updateSupport,
  });
}

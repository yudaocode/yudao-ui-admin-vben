import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 产品分页 Request VO */
export interface ErpProductPageReqVO extends PageParam {
  name?: string; // 产品名称
  categoryId?: number; // 产品分类编号
  createTime?: string[]; // 创建时间
}

/** ERP 产品 Response VO */
export interface ErpProductRespVO {
  id: number; // 产品编号
  name: string; // 产品名称
  barCode: string; // 产品条码
  categoryId: number; // 产品分类编号
  categoryName: string; // 产品分类
  unitId: number; // 单位编号
  unitName: string; // 单位
  status: number; // 产品状态，参见 CommonStatusEnum 枚举
  standard?: string; // 产品规格
  remark?: string; // 产品备注
  expiryDay?: number; // 保质期天数
  weight?: number; // 基础重量（kg）
  purchasePrice?: number; // 采购价格，单位：元
  salePrice?: number; // 销售价格，单位：元
  minPrice?: number; // 最低价格，单位：元
  createTime: Date; // 创建时间
}

/** ERP 产品新增/修改 Request VO */
export interface ProductSaveReqVO {
  id?: number; // 产品编号
  name: string; // 产品名称
  barCode: string; // 产品条码
  categoryId: number; // 产品分类编号
  unitId: number; // 单位编号
  status: number; // 产品状态，参见 CommonStatusEnum 枚举
  standard?: string; // 产品规格
  remark?: string; // 产品备注
  expiryDay?: number; // 保质期天数
  weight?: number; // 基础重量（kg）
  purchasePrice?: number; // 采购价格，单位：元
  salePrice?: number; // 销售价格，单位：元
  minPrice?: number; // 最低价格，单位：元
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[]; // 创建成功的名称数组
  updateNames: string[]; // 更新成功的名称数组
  failureNames: Record<string, string>; // 导入失败集合，key 为名称，value 为失败原因
}

/** 查询产品分页 */
export function getProductPage(params: ErpProductPageReqVO) {
  return requestClient.get<PageResult<ErpProductRespVO>>('/erp/product/page', {
    params,
  });
}

/** 查询产品精简列表 */
export function getSimpleProductList(status?: number) {
  return requestClient.get<ErpProductRespVO[]>('/erp/product/simple-list', {
    params: { status },
  });
}

/** 查询产品 */
export function getProduct(id: number) {
  return requestClient.get<ErpProductRespVO>(`/erp/product/get?id=${id}`);
}

/** 新增产品 */
export function createProduct(data: ProductSaveReqVO) {
  return requestClient.post<number>('/erp/product/create', data);
}

/** 更新产品 */
export function updateProduct(data: ProductSaveReqVO) {
  return requestClient.put<boolean>('/erp/product/update', data);
}

/** 删除产品 */
export function deleteProduct(id: number) {
  return requestClient.delete<boolean>(`/erp/product/delete?id=${id}`);
}

/** 导出产品 Excel */
export function exportProduct(params: ErpProductPageReqVO) {
  return requestClient.download('/erp/product/export-excel', { params });
}

/** 下载产品导入模板 */
export function importProductTemplate() {
  return requestClient.download('/erp/product/get-import-template');
}

/** 导入产品 */
export function importProduct(file: File, updateSupport: boolean) {
  return requestClient.upload<ErpImportRespVO>('/erp/product/import', {
    file,
    updateSupport,
  });
}

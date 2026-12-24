import { requestClient } from '#/api/request';

/** ERP 产品分类列表 Request VO */
export interface ErpProductCategoryListReqVO {
  name?: string; // 分类名称
  status?: number; // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 产品分类 Response VO */
export interface ErpProductCategoryRespVO {
  id: number; // 分类编号
  parentId: number; // 父分类编号
  name: string; // 分类名称
  code: string; // 分类编码
  sort?: number; // 分类排序
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  createTime: Date; // 创建时间
}

/** ERP 产品分类新增/修改 Request VO */
export interface ErpProductCategorySaveReqVO {
  id?: number; // 分类编号
  parentId: number; // 父分类编号
  name: string; // 分类名称
  code: string; // 分类编码
  sort: number; // 分类排序
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[]; // 创建成功的名称数组
  updateNames: string[]; // 更新成功的名称数组
  failureNames: Record<string, string>; // 导入失败集合，key 为名称，value 为失败原因
}

/** 查询产品分类列表 */
export function getProductCategoryList(params?: ErpProductCategoryListReqVO) {
  return requestClient.get<ErpProductCategoryRespVO[]>(
    '/erp/product-category/list',
    { params },
  );
}

/** 查询产品分类精简列表 */
export function getSimpleProductCategoryList(status?: number) {
  return requestClient.get<ErpProductCategoryRespVO[]>(
    '/erp/product-category/simple-list',
    { params: { status } },
  );
}

/** 查询产品分类 */
export function getProductCategory(id: number) {
  return requestClient.get<ErpProductCategoryRespVO>(
    `/erp/product-category/get?id=${id}`,
  );
}

/** 新增产品分类 */
export function createProductCategory(data: ErpProductCategorySaveReqVO) {
  return requestClient.post<number>('/erp/product-category/create', data);
}

/** 更新产品分类 */
export function updateProductCategory(data: ErpProductCategorySaveReqVO) {
  return requestClient.put<boolean>('/erp/product-category/update', data);
}

/** 删除产品分类 */
export function deleteProductCategory(id: number) {
  return requestClient.delete<boolean>(`/erp/product-category/delete?id=${id}`);
}

/** 导出产品分类 Excel */
export function exportProductCategory(params: ErpProductCategoryListReqVO) {
  return requestClient.download('/erp/product-category/export-excel', {
    params,
  });
}

/** 下载产品分类导入模板 */
export function importProductCategoryTemplate() {
  return requestClient.download('/erp/product-category/get-import-template');
}

/** 导入产品分类 */
export function importProductCategory(file: File, updateSupport: boolean) {
  return requestClient.upload<ErpImportRespVO>('/erp/product-category/import', {
    file,
    updateSupport,
  });
}

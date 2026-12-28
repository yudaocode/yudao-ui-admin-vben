import { requestClient } from '#/api/request';

/** 商品分类新增/更新 Request VO */
export interface ProductCategorySaveReqVO {
  id?: number; // 分类编号
  parentId: number; // 父分类编号
  name: string; // 分类名称
  picUrl: string; // 移动端分类图
  sort?: number; // 分类排序
  status: number; // 开启状态
  description?: string; // 分类描述
}

/** 商品分类 Response VO */
export interface ProductCategoryRespVO {
  id: number; // 分类编号
  parentId: number; // 父分类编号
  name: string; // 分类名称
  picUrl: string; // 移动端分类图
  sort: number; // 分类排序
  status: number; // 开启状态
  description?: string; // 分类描述
  createTime: Date; // 创建时间
}

/** 商品分类列表查询 Request VO */
export interface ProductCategoryListReqVO {
  name?: string; // 分类名称
  status?: number; // 开启状态
  parentId?: number; // 父分类编号
  parentIds?: number[]; // 父分类编号数组
}

/** 新增商品分类 */
export function createCategory(data: ProductCategorySaveReqVO) {
  return requestClient.post<number>('/product/category/create', data);
}

/** 更新商品分类 */
export function updateCategory(data: ProductCategorySaveReqVO) {
  return requestClient.put<boolean>('/product/category/update', data);
}

/** 删除商品分类 */
export function deleteCategory(id: number) {
  return requestClient.delete<boolean>(`/product/category/delete?id=${id}`);
}

/** 查询商品分类 */
export function getCategory(id: number) {
  return requestClient.get<ProductCategoryRespVO>(
    `/product/category/get?id=${id}`,
  );
}

/** 查询商品分类列表 */
export function getCategoryList(params: ProductCategoryListReqVO) {
  return requestClient.get<ProductCategoryRespVO[]>('/product/category/list', {
    params,
  });
}

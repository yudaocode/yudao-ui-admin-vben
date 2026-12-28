import { requestClient } from '#/api/request';

/** WMS 商品分类列表 Request VO */
export interface WmsItemCategoryListReqVO {
  parentId?: number; // 父级编号
  code?: string; // 分类编号
  name?: string; // 分类名称
  status?: number; // 状态，参见 CommonStatusEnum 枚举
}

/** WMS 商品分类新增/修改 Request VO */
export interface WmsItemCategorySaveReqVO {
  id?: number; // 编号
  parentId: number; // 父级编号
  code: string; // 分类编号
  name: string; // 分类名称
  sort: number; // 排序
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** WMS 商品分类 Response VO */
export interface WmsItemCategoryRespVO {
  id: number; // 编号
  parentId: number; // 父级编号
  code: string; // 分类编号
  name: string; // 分类名称
  sort: number; // 排序
  status: number; // 状态，参见 CommonStatusEnum 枚举
  createTime: Date; // 创建时间
}

/** 查询商品分类列表 */
export function getItemCategoryList(params?: WmsItemCategoryListReqVO) {
  return requestClient.get<WmsItemCategoryRespVO[]>('/wms/item-category/list', {
    params,
  });
}

/** 查询商品分类精简列表 */
export function getSimpleItemCategoryList() {
  return requestClient.get<WmsItemCategoryRespVO[]>(
    '/wms/item-category/simple-list',
  );
}

/** 查询商品分类 */
export function getItemCategory(id: number) {
  return requestClient.get<WmsItemCategoryRespVO>(
    `/wms/item-category/get?id=${id}`,
  );
}

/** 新增商品分类 */
export function createItemCategory(data: WmsItemCategorySaveReqVO) {
  return requestClient.post<number>('/wms/item-category/create', data);
}

/** 更新商品分类 */
export function updateItemCategory(data: WmsItemCategorySaveReqVO) {
  return requestClient.put<boolean>('/wms/item-category/update', data);
}

/** 删除商品分类 */
export function deleteItemCategory(id: number) {
  return requestClient.delete<boolean>(`/wms/item-category/delete?id=${id}`);
}

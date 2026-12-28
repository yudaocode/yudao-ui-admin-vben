import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 流程分类分页 Request VO */
export interface BpmCategoryPageReqVO extends PageParam {
  name?: string; // 分类名
  code?: string; // 分类标志
  status?: number; // 分类状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 流程分类新增/修改 Request VO */
export interface BpmCategorySaveReqVO {
  id?: number; // 分类编号
  name: string; // 分类名
  description?: string; // 分类描述
  code: string; // 分类标志
  status: number; // 分类状态，参见 CommonStatusEnum 枚举
  sort: number; // 分类排序
}

/** 流程分类 Response VO */
export interface BpmCategoryRespVO {
  id: number; // 分类编号
  name: string; // 分类名
  code: string; // 分类标志
  description?: string; // 分类描述
  status: number; // 分类状态，参见 CommonStatusEnum 枚举
  sort: number; // 分类排序
  createTime?: Date; // 创建时间
}

/** 查询流程分类分页 */
export function getCategoryPage(params: BpmCategoryPageReqVO) {
  return requestClient.get<PageResult<BpmCategoryRespVO>>(
    '/bpm/category/page',
    { params },
  );
}

/** 查询流程分类 */
export function getCategory(id: number) {
  return requestClient.get<BpmCategoryRespVO>(`/bpm/category/get?id=${id}`);
}

/** 新增流程分类 */
export function createCategory(data: BpmCategorySaveReqVO) {
  return requestClient.post<number>('/bpm/category/create', data);
}

/** 更新流程分类 */
export function updateCategory(data: BpmCategorySaveReqVO) {
  return requestClient.put<boolean>('/bpm/category/update', data);
}

/** 删除流程分类 */
export function deleteCategory(id: number) {
  return requestClient.delete<boolean>(`/bpm/category/delete?id=${id}`);
}

/** 查询流程分类精简列表 */
export function getSimpleCategoryList(status?: number) {
  return requestClient.get<BpmCategoryRespVO[]>('/bpm/category/simple-list', {
    params: { status },
  });
}

/** 批量更新流程分类排序 */
export function updateCategorySortBatch(ids: number[]) {
  const params = ids.join(',');
  return requestClient.put<boolean>(
    `/bpm/category/update-sort-batch?ids=${params}`,
  );
}

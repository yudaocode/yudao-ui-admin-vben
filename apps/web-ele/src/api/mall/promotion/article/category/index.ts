import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 文章分类分页 Request VO */
export interface ArticleCategoryPageReqVO extends PageParam {
  name?: string; // 文章分类名称
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 文章分类 Response VO */
export interface ArticleCategoryRespVO {
  name: string; // 文章分类名称
  picUrl: string; // 图标地址
  status: number; // 状态，参见 CommonStatusEnum 枚举
  sort: number; // 排序
  id: number; // 文章分类编号
  createTime: Date; // 创建时间
}

/** 文章分类精简信息 Response VO */
export interface ArticleCategorySimpleRespVO {
  id: number; // 文章分类编号
  name: string; // 文章分类名称
}

/** 文章分类创建 Request VO */
export interface ArticleCategoryCreateReqVO {
  name: string; // 文章分类名称
  picUrl?: string; // 图标地址
  status: number; // 状态，参见 CommonStatusEnum 枚举
  sort: number; // 排序
}

/** 文章分类更新 Request VO */
export interface ArticleCategoryUpdateReqVO {
  name: string; // 文章分类名称
  picUrl?: string; // 图标地址
  status: number; // 状态，参见 CommonStatusEnum 枚举
  sort: number; // 排序
  id: number; // 文章分类编号
}

/** 查询文章分类分页 */
export function getArticleCategoryPage(params: ArticleCategoryPageReqVO) {
  return requestClient.get<PageResult<ArticleCategoryRespVO>>(
    '/promotion/article-category/page',
    { params },
  );
}

/** 查询文章分类精简列表 */
export function getSimpleArticleCategoryList() {
  return requestClient.get<ArticleCategorySimpleRespVO[]>(
    '/promotion/article-category/list-all-simple',
  );
}

/** 查询文章分类 */
export function getArticleCategory(id: number) {
  return requestClient.get<ArticleCategoryRespVO>(
    `/promotion/article-category/get?id=${id}`,
  );
}

/** 新增文章分类 */
export function createArticleCategory(data: ArticleCategoryCreateReqVO) {
  return requestClient.post<number>('/promotion/article-category/create', data);
}

/** 更新文章分类 */
export function updateArticleCategory(data: ArticleCategoryUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/article-category/update', data);
}

/** 删除文章分类 */
export function deleteArticleCategory(id: number) {
  return requestClient.delete<boolean>(
    `/promotion/article-category/delete?id=${id}`,
  );
}

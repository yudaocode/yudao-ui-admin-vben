import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 文章管理分页 Request VO */
export interface ArticlePageReqVO extends PageParam {
  categoryId?: number; // 文章分类编号
  spuId?: number; // 关联商品编号
  title?: string; // 文章标题
  author?: string; // 文章作者
  status?: number; // 状态
  recommendHot?: boolean; // 是否热门(小程序)
  recommendBanner?: boolean; // 是否轮播图(小程序)
  createTime?: string[]; // 创建时间
}

/** 文章管理 Response VO */
export interface ArticleRespVO {
  categoryId: number; // 文章分类编号
  spuId: number; // 关联商品编号
  title: string; // 文章标题
  author: string; // 文章作者
  picUrl: string; // 文章封面图片地址
  introduction: string; // 文章简介
  sort: number; // 排序
  status: number; // 状态
  recommendHot: boolean; // 是否热门(小程序)
  recommendBanner: boolean; // 是否轮播图(小程序)
  content: string; // 文章内容
  id: number; // 文章编号
  browseCount: number; // 浏览量
  createTime: Date; // 创建时间
}

/** 文章管理创建 Request VO */
export interface ArticleCreateReqVO {
  categoryId: number; // 文章分类编号
  spuId: number; // 关联商品编号
  title: string; // 文章标题
  author?: string; // 文章作者
  picUrl: string; // 文章封面图片地址
  introduction?: string; // 文章简介
  sort: number; // 排序
  status: number; // 状态
  recommendHot: boolean; // 是否热门(小程序)
  recommendBanner: boolean; // 是否轮播图(小程序)
  content: string; // 文章内容
}

/** 文章管理更新 Request VO */
export interface ArticleUpdateReqVO {
  categoryId: number; // 文章分类编号
  spuId: number; // 关联商品编号
  title: string; // 文章标题
  author?: string; // 文章作者
  picUrl: string; // 文章封面图片地址
  introduction?: string; // 文章简介
  sort: number; // 排序
  status: number; // 状态
  recommendHot: boolean; // 是否热门(小程序)
  recommendBanner: boolean; // 是否轮播图(小程序)
  content: string; // 文章内容
  id: number; // 文章编号
}

/** 获得文章管理分页 */
export function getArticlePage(params: ArticlePageReqVO) {
  return requestClient.get<PageResult<ArticleRespVO>>(
    '/promotion/article/page',
    { params },
  );
}

/** 获得文章管理 */
export function getArticle(id: number) {
  return requestClient.get<ArticleRespVO>(`/promotion/article/get?id=${id}`);
}

/** 创建文章管理 */
export function createArticle(data: ArticleCreateReqVO) {
  return requestClient.post<number>('/promotion/article/create', data);
}

/** 更新文章管理 */
export function updateArticle(data: ArticleUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/article/update', data);
}

/** 删除文章管理 */
export function deleteArticle(id: number) {
  return requestClient.delete<boolean>(`/promotion/article/delete?id=${id}`);
}

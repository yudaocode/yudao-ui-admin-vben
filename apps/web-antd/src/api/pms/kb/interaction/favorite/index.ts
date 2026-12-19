import type { PageParam, PageResult } from '@vben/request';

import type { PmsKnowledgeInteractionItemRespVO } from '../types';

import { requestClient } from '#/api/request';

/** 知识收藏（关注）分页 Request VO */
export interface PmsKnowledgeFavoritePageReqVO extends PageParam {
  type?: number; // 对象类型，参见 PmsKnowledgeObjectTypeEnum 枚举
}

/** 知识收藏（关注）保存 Request VO */
export interface PmsKnowledgeFavoriteSaveReqVO {
  type: number; // 对象类型，参见 PmsKnowledgeObjectTypeEnum 枚举
  entityId: number; // 对象编号
}

/** 关注知识对象 */
export function createKnowledgeFavorite(data: PmsKnowledgeFavoriteSaveReqVO) {
  return requestClient.post<boolean>('/pms/kb/favorite/create', data);
}

/** 取消关注知识对象 */
export function deleteKnowledgeFavorite(type: number, entityId: number) {
  return requestClient.delete<boolean>('/pms/kb/favorite/delete', {
    params: { type, entityId },
  });
}

/** 查询我的关注分页 */
export function getKnowledgeFavoritePage(
  params: PmsKnowledgeFavoritePageReqVO,
) {
  return requestClient.get<PageResult<PmsKnowledgeInteractionItemRespVO>>(
    '/pms/kb/favorite/page',
    { params },
  );
}

/** 查询知识库内我的关注列表 */
export function getKnowledgeFavoriteList(libraryId: number) {
  return requestClient.get<PmsKnowledgeInteractionItemRespVO[]>(
    '/pms/kb/favorite/list',
    { params: { libraryId } },
  );
}

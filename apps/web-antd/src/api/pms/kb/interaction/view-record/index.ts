import type { PmsKnowledgeInteractionItemRespVO } from '../types';

import { requestClient } from '#/api/request';

/** 知识最近浏览 Response VO */
export interface PmsKnowledgeRecentListRespVO {
  todayItems: PmsKnowledgeInteractionItemRespVO[]; // 今天浏览列表
  yesterdayItems: PmsKnowledgeInteractionItemRespVO[]; // 昨天浏览列表
  recent30DayItems: PmsKnowledgeInteractionItemRespVO[]; // 更早 30 天浏览列表
}

/** 查询最近浏览列表 */
export function getKnowledgeRecentViewRecordList(libraryId?: number) {
  return requestClient.get<PmsKnowledgeRecentListRespVO>(
    '/pms/kb/view-record/recent-list',
    { params: { libraryId } },
  );
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 公众号已发布列表的分页 Request VO */
export interface MpFreePublishPageReqVO extends PageParam {
  accountId: number; // 公众号账号的编号
}

/** 公众号已发布图文的条目，对应 WxJava WxMpFreePublishArticles */
export interface MpFreePublishArticle {
  title?: string; // 标题
  author?: string; // 作者
  digest?: string; // 摘要
  content?: string; // 内容
  contentSourceUrl?: string; // 原文链接
  thumbMediaId?: string; // 封面图的素材编号
  showCoverPic?: number; // 是否显示封面
  needOpenComment?: number; // 是否打开评论
  onlyFansCanComment?: number; // 是否只有粉丝可以评论
  thumbUrl?: string; // 封面图地址，列表时后端按 thumbMediaId 回填
  picUrl?: string; // 用于预览封面，前端自加，后端没有
  url?: string; // 文章链接
  isDeleted?: boolean; // 是否已删除
}

/** 公众号已发布图文的内容，对应 WxJava WxMpFreePublishInfo */
export interface MpFreePublishContent {
  newsItem?: MpFreePublishArticle[]; // 图文条目
}

/** 公众号已发布图文列表的一项，对应 WxJava WxMpFreePublishItem */
export interface MpFreePublishItem {
  articleId?: string; // 发布记录的编号
  content?: MpFreePublishContent; // 图文内容
  updateTime?: string; // 更新时间
}

/** 查询已发布的图文分页 */
export function getFreePublishPage(params: MpFreePublishPageReqVO) {
  return requestClient.get<PageResult<MpFreePublishItem>>(
    '/mp/free-publish/page',
    {
      params,
    },
  );
}

/** 删除已发布的图文 */
export function deleteFreePublish(accountId: number, articleId: string) {
  return requestClient.delete<boolean>('/mp/free-publish/delete', {
    params: { accountId, articleId },
  });
}

/** 发布草稿 */
export function submitFreePublish(accountId: number, mediaId: string) {
  return requestClient.post<string>('/mp/free-publish/submit', null, {
    params: { accountId, mediaId },
  });
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** OA 讨论回复 */
export interface OaDiscussionReplyRespVO {
  id?: number; // 回复编号
  discussionId: number; // 讨论编号
  userId?: number; // 回复人用户编号
  userName?: string; // 回复人用户昵称
  parentId?: number; // 父回复编号
  replyUserId?: number; // 被回复人用户编号
  replyUserName?: string; // 被回复人用户昵称
  content: string; // 回复内容
  likeCount?: number; // 点赞数
  liked?: boolean; // 当前用户是否已点赞
  likeUserNames?: string[]; // 点赞人用户昵称列表
  createTime?: Date; // 创建时间
  children?: OaDiscussionReplyRespVO[]; // 楼层内的子回复
}

/** OA 讨论回复新增 Request VO */
export interface OaDiscussionReplyCreateReqVO {
  discussionId: number; // 讨论编号
  parentId?: number; // 父回复编号
  content: string; // 回复内容
}

/** OA 讨论回复分页 Request VO */
export interface OaDiscussionReplyPageReqVO extends PageParam {
  sortingFields?: { field: string; order: string }[]; // 排序字段
  discussionId?: number; // 讨论编号
  userId?: number; // 回复人用户编号
}

/** 查询讨论回复分页（主回复含子回复） */
export function getDiscussionReplyPage(params: OaDiscussionReplyPageReqVO) {
  return requestClient.get<PageResult<OaDiscussionReplyRespVO>>(
    '/oa/discussion-reply/page',
    { params },
  );
}

/** 新增讨论回复 */
export function createDiscussionReply(data: OaDiscussionReplyCreateReqVO) {
  return requestClient.post<number>('/oa/discussion-reply/create', data);
}

/** 删除讨论回复 */
export function deleteDiscussionReply(id: number) {
  return requestClient.delete<boolean>('/oa/discussion-reply/delete', {
    params: { id },
  });
}

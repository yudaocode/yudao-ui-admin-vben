import { requestClient } from '#/api/request';

/** OA 讨论投票选项 */
export interface OaVoteOptionRespVO {
  id?: number; // 投票选项编号
  title: string; // 选项标题
  color?: string; // 选项颜色
  sort: number; // 显示顺序
  voteCount?: number; // 投票数
  voted?: boolean; // 当前用户是否已选择
  voterUserNames?: string[]; // 投票人用户昵称列表
}

/** OA 投票选项新增/修改 Request VO */
export interface OaVoteOptionSaveReqVO {
  title: string; // 选项标题
  color?: string; // 选项颜色
  sort: number; // 显示顺序
}

/** 参与讨论投票 */
export function voteDiscussion(discussionId: number, optionIds: number[]) {
  return requestClient.post<boolean>('/oa/discussion-vote/create', {
    discussionId,
    optionIds,
  });
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 签到记录分页 Request VO */
export interface MemberSignInRecordPageReqVO extends PageParam {
  nickname?: string; // 签到用户
  day?: number; // 第几天签到
  userId?: number; // 用户编号
  createTime?: string[]; // 签到时间
}

/** 签到记录 Response VO */
export interface MemberSignInRecordRespVO {
  id: number; // 签到自增 id
  userId: number; // 签到用户
  nickname?: string; // 昵称
  day: number; // 第几天签到
  point: number; // 签到的积分
  createTime: Date; // 签到时间
}

/** 获得签到记录分页 */
export function getSignInRecordPage(params: MemberSignInRecordPageReqVO) {
  return requestClient.get<PageResult<MemberSignInRecordRespVO>>(
    '/member/sign-in/record/page',
    { params },
  );
}

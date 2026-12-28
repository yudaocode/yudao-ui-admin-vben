import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 会员经验记录分页 Request VO */
export interface MemberExperienceRecordPageReqVO extends PageParam {
  userId?: number; // 用户编号
  bizId?: string; // 业务编号
  bizType?: number; // 业务类型，参见 MemberExperienceBizTypeEnum 枚举
  title?: string; // 标题
  createTime?: string[]; // 创建时间
}

/** 会员经验记录 Response VO */
export interface MemberExperienceRecordRespVO {
  id: number; // 编号
  userId: number; // 用户编号
  bizId: string; // 业务编号
  bizType: number; // 业务类型，参见 MemberExperienceBizTypeEnum 枚举
  title: string; // 标题
  experience: number; // 经验
  totalExperience: number; // 变更后的经验
  description: string; // 描述
  createTime: Date; // 创建时间
}

/** 查询会员经验记录 */
export function getExperienceRecord(id: number) {
  return requestClient.get<MemberExperienceRecordRespVO>(
    `/member/experience-record/get?id=${id}`,
  );
}

/** 查询会员经验记录分页 */
export function getExperienceRecordPage(
  params: MemberExperienceRecordPageReqVO,
) {
  return requestClient.get<PageResult<MemberExperienceRecordRespVO>>(
    '/member/experience-record/page',
    { params },
  );
}

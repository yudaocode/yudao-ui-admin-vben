import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 佣金记录分页 Request VO */
export interface BrokerageRecordPageReqVO extends PageParam {
  userId?: number; // 用户编号
  bizType?: number; // 业务类型
  status?: number; // 状态
  createTime?: string[]; // 创建时间
  sourceUserLevel?: number; // 用户类型
}

/** 佣金记录 Response VO */
export interface BrokerageRecordRespVO {
  userId: number; // 用户编号
  bizId: string; // 业务编号
  bizType: number; // 业务类型
  title: string; // 标题
  price: number; // 金额
  totalPrice: number; // 当前总佣金
  description: string; // 说明
  status: number; // 状态
  frozenDays: number; // 冻结时间（天）
  unfreezeTime?: Date; // 解冻时间
  sourceUserLevel?: number; // 来源用户等级
  sourceUserId?: number; // 来源用户编号
  id: number; // 编号
  createTime: Date; // 创建时间
  userAvatar?: string; // 用户头像
  userNickname?: string; // 用户昵称
  sourceUserAvatar?: string; // 来源用户头像
  sourceUserNickname?: string; // 来源用户昵称
}

/** 查询佣金记录分页 */
export function getBrokerageRecordPage(params: BrokerageRecordPageReqVO) {
  return requestClient.get<PageResult<BrokerageRecordRespVO>>(
    '/trade/brokerage-record/page',
    { params },
  );
}

/** 查询佣金记录 */
export function getBrokerageRecord(id: number) {
  return requestClient.get<BrokerageRecordRespVO>(
    `/trade/brokerage-record/get?id=${id}`,
  );
}

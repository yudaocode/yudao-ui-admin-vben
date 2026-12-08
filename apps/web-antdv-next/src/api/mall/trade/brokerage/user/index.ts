import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 分销用户创建 Request VO */
export interface BrokerageUserCreateReqVO {
  userId: number; // 分销用户编号
  bindUserId: number; // 推广员编号
}

/** 分销用户分页 Request VO */
export interface BrokerageUserPageReqVO extends PageParam {
  bindUserId?: number; // 推广员编号
  brokerageEnabled?: boolean; // 推广资格
  createTime?: string[]; // 创建时间
  level?: number; // 用户等级
  bindUserTime?: string[]; // 绑定时间
}

/** 分销用户 Response VO */
export interface BrokerageUserRespVO {
  bindUserId: number; // 推广员编号
  bindUserTime?: Date; // 推广员绑定时间
  brokerageEnabled: boolean; // 推广资格
  brokerageTime?: Date; // 成为分销员时间
  price: number; // 可用佣金
  frozenPrice: number; // 冻结佣金
  id: number; // 用户编号
  createTime: Date; // 创建时间
  avatar: string; // 用户头像
  nickname: string; // 用户昵称
  brokerageUserCount: number; // 推广用户数量
  brokerageOrderCount: number; // 推广订单数量
  brokerageOrderPrice: number; // 推广订单金额
  withdrawPrice: number; // 已提现金额
  withdrawCount: number; // 已提现次数
}

/** 分销用户 - 修改推广员 Request VO */
export interface BrokerageUserUpdateBrokerageUserReqVO {
  id: number; // 用户编号
  bindUserId: number; // 推广员编号
}

/** 分销用户 - 清除推广员 Request VO */
export interface BrokerageUserClearBrokerageUserReqVO {
  id: number; // 用户编号
}

/** 分销用户 - 修改推广员 Request VO */
export interface BrokerageUserUpdateBrokerageEnabledReqVO {
  id: number; // 用户编号
  enabled: boolean; // 推广资格
}

/** 创建分销用户 */
export function createBrokerageUser(data: BrokerageUserCreateReqVO) {
  return requestClient.post<number>('/trade/brokerage-user/create', data);
}

/** 获得分销用户分页 */
export function getBrokerageUserPage(params: BrokerageUserPageReqVO) {
  return requestClient.get<PageResult<BrokerageUserRespVO>>(
    '/trade/brokerage-user/page',
    { params },
  );
}

/** 获得分销用户 */
export function getBrokerageUser(id: number) {
  return requestClient.get<BrokerageUserRespVO>(
    `/trade/brokerage-user/get?id=${id}`,
  );
}

/** 修改推广员 */
export function updateBindUser(data: BrokerageUserUpdateBrokerageUserReqVO) {
  return requestClient.put<boolean>(
    '/trade/brokerage-user/update-bind-user',
    data,
  );
}

/** 清除推广员 */
export function clearBindUser(data: BrokerageUserClearBrokerageUserReqVO) {
  return requestClient.put<boolean>(
    '/trade/brokerage-user/clear-bind-user',
    data,
  );
}

/** 修改推广资格 */
export function updateBrokerageEnabled(
  data: BrokerageUserUpdateBrokerageEnabledReqVO,
) {
  return requestClient.put<boolean>(
    '/trade/brokerage-user/update-brokerage-enable',
    data,
  );
}

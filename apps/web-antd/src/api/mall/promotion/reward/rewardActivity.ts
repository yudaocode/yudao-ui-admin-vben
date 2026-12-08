import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 满减送活动创建 Request VO */
export interface RewardActivityCreateReqVO {
  name: string; // 活动标题
  startTime: Date; // 开始时间
  endTime: Date; // 结束时间
  remark?: string; // 备注
  conditionType: number; // 条件类型
  productScope: number; // 商品范围
  productScopeValues?: number[]; // 商品范围编号的数组
  rules?: RewardActivityRuleVO[];
}

/** 优惠规则 */
export interface RewardActivityRuleVO {
  limit: number; // 优惠门槛
  discountPrice: number; // 优惠价格
  freeDelivery: boolean; // 是否包邮
  point: number; // 赠送的积分
  giveCouponTemplateCounts?: Record<number, number>; // 赠送的优惠劵编号的数组
}

/** 满减送活动更新 Request VO */
export interface RewardActivityUpdateReqVO {
  name: string; // 活动标题
  startTime: Date; // 开始时间
  endTime: Date; // 结束时间
  remark?: string; // 备注
  conditionType: number; // 条件类型
  productScope: number; // 商品范围
  productScopeValues?: number[]; // 商品范围编号的数组
  rules?: RewardActivityRuleVO[];
  id: number; // 活动编号
}

/** 满减送活动分页 Request VO */
export interface RewardActivityPageReqVO extends PageParam {
  name?: string; // 活动标题
  status?: number; // 活动状态
}

/** 满减送活动 Response VO */
export interface RewardActivityRespVO {
  name: string; // 活动标题
  startTime: Date; // 开始时间
  endTime: Date; // 结束时间
  remark?: string; // 备注
  conditionType: number; // 条件类型
  productScope: number; // 商品范围
  productScopeValues?: number[]; // 商品范围编号的数组
  rules?: RewardActivityRuleVO[];
  id: number; // 活动编号
  status: number; // 活动状态
  createTime: Date; // 创建时间
}

/** 创建满减送活动 */
export function createRewardActivity(data: RewardActivityCreateReqVO) {
  return requestClient.post<number>('/promotion/reward-activity/create', data);
}

/** 更新满减送活动 */
export function updateRewardActivity(data: RewardActivityUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/reward-activity/update', data);
}

/** 获得满减送活动分页 */
export function getRewardActivityPage(params: RewardActivityPageReqVO) {
  return requestClient.get<PageResult<RewardActivityRespVO>>(
    '/promotion/reward-activity/page',
    { params },
  );
}

/** 获得满减送活动 */
export function getRewardActivity(id: number) {
  return requestClient.get<RewardActivityRespVO>(
    `/promotion/reward-activity/get?id=${id}`,
  );
}

/** 删除满减送活动 */
export function deleteRewardActivity(id: number) {
  return requestClient.delete<boolean>(
    `/promotion/reward-activity/delete?id=${id}`,
  );
}

/** 关闭满减送活动 */
export function closeRewardActivity(id: number) {
  return requestClient.put<boolean>(
    `/promotion/reward-activity/close?id=${id}`,
  );
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 砍价活动分页 Request VO */
export interface BargainActivityPageReqVO extends PageParam {
  name?: string; // 砍价名称
  status?: number; // 活动状态
}

/** 砍价活动的分页项 Response VO */
export interface BargainActivityPageItemRespVO {
  name: string; // 砍价活动名称
  spuId: number; // 商品 SPU 编号
  skuId: number; // 商品 SKU 编号
  bargainFirstPrice: number; // 砍价起始价格
  bargainMinPrice: number; // 砍价底价
  stock: number; // 活动库存
  totalLimitCount: number; // 总限购数量
  startTime: Date; // 活动开始时间
  endTime: Date; // 活动结束时间
  helpMaxCount: number; // 最大助力次数
  bargainCount: number; // 最大帮砍次数
  randomMinPrice: number; // 用户每次砍价的最小金额
  randomMaxPrice: number; // 用户每次砍价的最大金额
  id: number; // 活动编号
  spuName: string; // 商品名称
  picUrl: string; // 商品主图
  status: number; // 活动状态
  totalStock: number; // 活动总库存
  createTime: Date; // 创建时间
  recordUserCount: number; // 总砍价的用户数量
  recordSuccessUserCount: number; // 成功砍价的用户数量
  helpUserCount: number; // 帮助砍价的用户数量
}

/** 砍价活动 Response VO */
export interface BargainActivityRespVO {
  name: string; // 砍价活动名称
  spuId: number; // 商品 SPU 编号
  skuId: number; // 商品 SKU 编号
  bargainFirstPrice: number; // 砍价起始价格
  bargainMinPrice: number; // 砍价底价
  stock: number; // 活动库存
  totalLimitCount: number; // 总限购数量
  startTime: Date; // 活动开始时间
  endTime: Date; // 活动结束时间
  helpMaxCount: number; // 最大助力次数
  bargainCount: number; // 最大帮砍次数
  randomMinPrice: number; // 用户每次砍价的最小金额
  randomMaxPrice: number; // 用户每次砍价的最大金额
  id: number; // 活动编号
  status: number; // 活动状态
  createTime: Date; // 创建时间
}

/** 砍价活动创建 Request VO */
export interface BargainActivityCreateReqVO {
  name: string; // 砍价活动名称
  spuId: number; // 商品 SPU 编号
  skuId: number; // 商品 SKU 编号
  bargainFirstPrice: number; // 砍价起始价格
  bargainMinPrice: number; // 砍价底价
  stock: number; // 活动库存
  totalLimitCount: number; // 总限购数量
  startTime: Date; // 活动开始时间
  endTime: Date; // 活动结束时间
  helpMaxCount: number; // 最大助力次数
  bargainCount: number; // 最大帮砍次数
  randomMinPrice: number; // 用户每次砍价的最小金额
  randomMaxPrice: number; // 用户每次砍价的最大金额
}

/** 砍价活动更新 Request VO */
export interface BargainActivityUpdateReqVO {
  name: string; // 砍价活动名称
  spuId: number; // 商品 SPU 编号
  skuId: number; // 商品 SKU 编号
  bargainFirstPrice: number; // 砍价起始价格
  bargainMinPrice: number; // 砍价底价
  stock: number; // 活动库存
  totalLimitCount: number; // 总限购数量
  startTime: Date; // 活动开始时间
  endTime: Date; // 活动结束时间
  helpMaxCount: number; // 最大助力次数
  bargainCount: number; // 最大帮砍次数
  randomMinPrice: number; // 用户每次砍价的最小金额
  randomMaxPrice: number; // 用户每次砍价的最大金额
  id: number; // 活动编号
}

/** 砍价活动 */
export interface BargainActivity {
  id?: number; // 活动编号
  name?: string; // 活动名称
  startTime?: Date; // 开始时间
  endTime?: Date; // 结束时间
  status?: number; // 状态
  helpMaxCount?: number; // 达到该人数，才能砍到低价
  bargainCount?: number; // 最大帮砍次数
  totalLimitCount?: number; // 最大购买次数
  spuId: number; // 商品 SPU 编号
  skuId: number; // 商品 SKU 编号
  bargainFirstPrice: number; // 砍价起始价格，单位：分
  bargainMinPrice: number; // 砍价底价
  stock: number; // 活动库存
  randomMinPrice?: number; // 用户每次砍价的最小金额，单位：分
  randomMaxPrice?: number; // 用户每次砍价的最大金额，单位：分
}

/** 砍价活动所需属性。选择的商品和属性的时候使用方便使用活动的通用封装 */
export interface BargainProduct {
  spuId: number; // 商品 SPU 编号
  skuId: number; // 商品 SKU 编号
  bargainFirstPrice: number; // 砍价起始价格，单位：分
  bargainMinPrice: number; // 砍价底价
  stock: number; // 活动库存
}

/** 查询砍价活动分页 */
export function getBargainActivityPage(params: BargainActivityPageReqVO) {
  return requestClient.get<PageResult<BargainActivityPageItemRespVO>>(
    '/promotion/bargain-activity/page',
    { params },
  );
}

/** 查询砍价活动 */
export function getBargainActivity(id: number) {
  return requestClient.get<BargainActivityRespVO>(
    `/promotion/bargain-activity/get?id=${id}`,
  );
}

/** 新增砍价活动 */
export function createBargainActivity(data: BargainActivityCreateReqVO) {
  return requestClient.post<number>('/promotion/bargain-activity/create', data);
}

/** 更新砍价活动 */
export function updateBargainActivity(data: BargainActivityUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/bargain-activity/update', data);
}

/** 关闭砍价活动 */
export function closeBargainActivity(id: number) {
  return requestClient.put<boolean>(
    `/promotion/bargain-activity/close?id=${id}`,
  );
}

/** 删除砍价活动 */
export function deleteBargainActivity(id: number) {
  return requestClient.delete<boolean>(
    `/promotion/bargain-activity/delete?id=${id}`,
  );
}

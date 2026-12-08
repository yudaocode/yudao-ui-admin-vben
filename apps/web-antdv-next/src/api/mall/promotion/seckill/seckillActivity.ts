import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 秒杀活动分页 Request VO */
export interface SeckillActivityPageReqVO extends PageParam {
  name?: string; // 秒杀活动名称
  status?: number; // 活动状态
  configId?: number; // 秒杀时段id
  createTime?: string[]; // 创建时间
}

/** 秒杀活动 Response VO */
export interface SeckillActivityRespVO {
  spuId: number; // 秒杀活动商品 id
  name: string; // 秒杀活动名称
  remark?: string; // 备注
  startTime: Date; // 活动开始时间
  endTime: Date; // 活动结束时间
  sort: number; // 排序
  configIds: number[]; // 秒杀时段 id
  totalLimitCount: number; // 总限购数量
  singleLimitCount: number; // 单次限够数量
  id: number; // 秒杀活动 id
  products: SeckillProductRespVO[]; // 秒杀商品
  status: number; // 活动状态
  totalPrice: number; // 订单实付金额，单位：分
  stock: number; // 秒杀库存
  totalStock: number; // 秒杀总库存
  orderCount: number; // 新增订单数
  userCount: number; // 付款人数
  createTime: Date; // 创建时间
  spuName: string; // 商品名称
  picUrl: string; // 商品主图
  marketPrice: number; // 商品市场价，单位：分
  seckillPrice: number; // 秒杀金额，单位：分
}

/** 秒杀参与商品 Response VO */
export interface SeckillProductRespVO {
  skuId: number; // 商品sku_id
  seckillPrice: number; // 秒杀金额，单位：分
  stock: number; // 秒杀库存
  id: number; // 秒杀参与商品编号
  createTime: Date; // 创建时间
}

/** 秒杀活动的详细 Response VO */
export interface SeckillActivityDetailRespVO {
  spuId: number; // 秒杀活动商品 id
  name: string; // 秒杀活动名称
  remark?: string; // 备注
  startTime: Date; // 活动开始时间
  endTime: Date; // 活动结束时间
  sort: number; // 排序
  configIds: number[]; // 秒杀时段 id
  totalLimitCount: number; // 总限购数量
  singleLimitCount: number; // 单次限够数量
  id: number; // 秒杀活动id
  products: SeckillProductRespVO[]; // 秒杀商品
}

/** 秒杀活动创建 Request VO */
export interface SeckillActivityCreateReqVO {
  spuId: number; // 秒杀活动商品 id
  name: string; // 秒杀活动名称
  remark?: string; // 备注
  startTime: Date; // 活动开始时间
  endTime: Date; // 活动结束时间
  sort: number; // 排序
  configIds: number[]; // 秒杀时段 id
  totalLimitCount?: number; // 总限购数量
  singleLimitCount?: number; // 单次限够数量
  products?: SeckillProductBaseVO[]; // 秒杀商品
}

/** SeckillProductBaseVO */
export interface SeckillProductBaseVO {
  skuId: number; // 商品sku_id
  seckillPrice: number; // 秒杀金额，单位：分
  stock: number; // 秒杀库存
}

/** 秒杀活动更新 Request VO */
export interface SeckillActivityUpdateReqVO {
  spuId: number; // 秒杀活动商品 id
  name: string; // 秒杀活动名称
  remark?: string; // 备注
  startTime: Date; // 活动开始时间
  endTime: Date; // 活动结束时间
  sort: number; // 排序
  configIds: number[]; // 秒杀时段 id
  totalLimitCount?: number; // 总限购数量
  singleLimitCount?: number; // 单次限够数量
  id?: number; // 秒杀活动id
  products?: SeckillProductBaseVO[]; // 秒杀商品
}

/** 获得秒杀活动分页 */
export function getSeckillActivityPage(params: SeckillActivityPageReqVO) {
  return requestClient.get<PageResult<SeckillActivityRespVO>>(
    '/promotion/seckill-activity/page',
    { params },
  );
}

/** 获得秒杀活动列表，基于活动编号数组 */
export function getSeckillActivityListByIds(ids: number[]) {
  return requestClient.get<SeckillActivityRespVO[]>(
    `/promotion/seckill-activity/list-by-ids?ids=${ids.join(',')}`,
  );
}

/** 获得秒杀活动 */
export function getSeckillActivity(id: number) {
  return requestClient.get<SeckillActivityDetailRespVO>(
    `/promotion/seckill-activity/get?id=${id}`,
  );
}

/** 创建秒杀活动 */
export function createSeckillActivity(data: SeckillActivityCreateReqVO) {
  return requestClient.post<number>('/promotion/seckill-activity/create', data);
}

/** 更新秒杀活动 */
export function updateSeckillActivity(data: SeckillActivityUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/seckill-activity/update', data);
}

/** 关闭秒杀活动 */
export function closeSeckillActivity(id: number) {
  return requestClient.put<boolean>(
    `/promotion/seckill-activity/close?id=${id}`,
  );
}

/** 删除秒杀活动 */
export function deleteSeckillActivity(id: number) {
  return requestClient.delete<boolean>(
    `/promotion/seckill-activity/delete?id=${id}`,
  );
}

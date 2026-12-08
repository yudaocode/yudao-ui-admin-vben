import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 限时折扣活动分页 Request VO */
export interface DiscountActivityPageReqVO extends PageParam {
  name?: string; // 活动标题
  status?: number; // 活动状态
  createTime?: string[]; // 创建时间
}

/** 限时折扣活动 Response VO */
export interface DiscountActivityRespVO {
  name: string; // 活动标题
  startTime: Date; // 开始时间
  endTime: Date; // 结束时间
  remark?: string; // 备注
  id: number; // 活动编号
  status: number; // 活动状态
  createTime: Date; // 创建时间
  products: DiscountActivityProductVO[]; // 限时折扣商品
}

/** 商品 */
export interface DiscountActivityProductVO {
  spuId: number; // 商品 SPU 编号
  skuId: number; // 商品 SKU 编号
  discountType: number; // 优惠类型
  discountPercent?: number; // 折扣百分比
  discountPrice?: number; // 优惠金额
}

/** 限时折扣活动创建 Request VO */
export interface DiscountActivityCreateReqVO {
  name: string; // 活动标题
  startTime: Date; // 开始时间
  endTime: Date; // 结束时间
  remark?: string; // 备注
  products: DiscountActivityProductVO[];
}

/** 限时折扣活动更新 Request VO */
export interface DiscountActivityUpdateReqVO {
  name: string; // 活动标题
  startTime: Date; // 开始时间
  endTime: Date; // 结束时间
  remark?: string; // 备注
  id: number; // 活动编号
  products: DiscountActivityProductVO[];
}

/** 获得限时折扣活动分页 */
export function getDiscountActivityPage(params: DiscountActivityPageReqVO) {
  return requestClient.get<PageResult<DiscountActivityRespVO>>(
    '/promotion/discount-activity/page',
    { params },
  );
}

/** 获得限时折扣活动 */
export function getDiscountActivity(id: number) {
  return requestClient.get<DiscountActivityRespVO>(
    `/promotion/discount-activity/get?id=${id}`,
  );
}

/** 创建限时折扣活动 */
export function createDiscountActivity(data: DiscountActivityCreateReqVO) {
  return requestClient.post<number>(
    '/promotion/discount-activity/create',
    data,
  );
}

/** 更新限时折扣活动 */
export function updateDiscountActivity(data: DiscountActivityUpdateReqVO) {
  return requestClient.put<boolean>(
    '/promotion/discount-activity/update',
    data,
  );
}

/** 关闭限时折扣活动 */
export function closeDiscountActivity(id: number) {
  return requestClient.put<boolean>(
    `/promotion/discount-activity/close?id=${id}`,
  );
}

/** 删除限时折扣活动 */
export function deleteDiscountActivity(id: number) {
  return requestClient.delete<boolean>(
    `/promotion/discount-activity/delete?id=${id}`,
  );
}

import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 优惠券模板创建 Request VO */
export interface CouponTemplateCreateReqVO {
  name: string; // 优惠券名
  description?: string; // 优惠券说明
  totalCount: number; // 发行总量
  takeLimitCount: number; // 每人限领个数
  takeType: number; // 领取方式
  usePrice: number; // 是否设置满多少金额可用
  productScope: number; // 商品范围
  productScopeValues?: number[]; // 商品范围编号的数组
  validityType: number; // 生效日期类型
  validStartTime?: Date; // 固定日期 - 生效开始时间
  validEndTime?: Date; // 固定日期 - 生效结束时间
  fixedStartTerm?: number; // 领取日期 - 开始天数
  fixedEndTerm?: number; // 领取日期 - 结束天数
  discountType: number; // 优惠类型
  discountPercent?: number; // 折扣百分比
  discountPrice?: number; // 优惠金额
  discountLimitPrice?: number; // 折扣上限
}

/** 优惠券模板更新 Request VO */
export interface CouponTemplateUpdateReqVO {
  name: string; // 优惠券名
  description?: string; // 优惠券说明
  totalCount: number; // 发行总量
  takeLimitCount: number; // 每人限领个数
  takeType: number; // 领取方式
  usePrice: number; // 是否设置满多少金额可用
  productScope: number; // 商品范围
  productScopeValues?: number[]; // 商品范围编号的数组
  validityType: number; // 生效日期类型
  validStartTime?: Date; // 固定日期 - 生效开始时间
  validEndTime?: Date; // 固定日期 - 生效结束时间
  fixedStartTerm?: number; // 领取日期 - 开始天数
  fixedEndTerm?: number; // 领取日期 - 结束天数
  discountType: number; // 优惠类型
  discountPercent?: number; // 折扣百分比
  discountPrice?: number; // 优惠金额
  discountLimitPrice?: number; // 折扣上限
  id: number; // 模板编号
}

/** 优惠券模板更新状态 Request VO */
export interface CouponTemplateUpdateStatusReqVO {
  id: number; // 优惠券模板编号
  status: number; // 状态
}

/** 优惠券模板 Response VO */
export interface CouponTemplateRespVO {
  name: string; // 优惠券名
  description?: string; // 优惠券说明
  totalCount: number; // 发行总量
  takeLimitCount: number; // 每人限领个数
  takeType: number; // 领取方式
  usePrice: number; // 是否设置满多少金额可用
  productScope: number; // 商品范围
  productScopeValues?: number[]; // 商品范围编号的数组
  validityType: number; // 生效日期类型
  validStartTime?: Date; // 固定日期 - 生效开始时间
  validEndTime?: Date; // 固定日期 - 生效结束时间
  fixedStartTerm?: number; // 领取日期 - 开始天数
  fixedEndTerm?: number; // 领取日期 - 结束天数
  discountType: number; // 优惠类型
  discountPercent?: number; // 折扣百分比
  discountPrice?: number; // 优惠金额
  discountLimitPrice?: number; // 折扣上限
  id: number; // 模板编号
  status: number; // 状态
  takeCount: number; // 领取优惠券的数量
  useCount: number; // 使用优惠券的次数
  createTime: Date; // 创建时间
}

/** 优惠券模板分页 Request VO */
export interface CouponTemplatePageReqVO extends PageParam {
  name?: string; // 优惠券名
  status?: number; // 状态
  discountType?: number; // 优惠类型
  createTime?: string[]; // 创建时间
  canTakeTypes?: number[]; // 可以领取的类型
  productScope?: number; // 商品范围
  productScopeValue?: number; // 商品范围编号
}

/** 新增优惠券模板 */
export function createCouponTemplate(data: CouponTemplateCreateReqVO) {
  return requestClient.post<number>('/promotion/coupon-template/create', data);
}

/** 更新优惠券模板 */
export function updateCouponTemplate(data: CouponTemplateUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/coupon-template/update', data);
}

/** 更新优惠券模板状态 */
export function updateCouponTemplateStatus(id: number, status: number) {
  return requestClient.put<boolean>(
    '/promotion/coupon-template/update-status',
    {
      id,
      status,
    },
  );
}

/** 删除优惠券模板 */
export function deleteCouponTemplate(id: number) {
  return requestClient.delete<boolean>(
    `/promotion/coupon-template/delete?id=${id}`,
  );
}

/** 查询优惠券模板 */
export function getCouponTemplate(id: number) {
  return requestClient.get<CouponTemplateRespVO>(
    `/promotion/coupon-template/get?id=${id}`,
  );
}

/** 查询优惠券模板分页 */
export function getCouponTemplatePage(params: CouponTemplatePageReqVO) {
  return requestClient.get<PageResult<CouponTemplateRespVO>>(
    '/promotion/coupon-template/page',
    { params },
  );
}

/** 查询优惠券模板列表 */
export function getCouponTemplateList(ids: number[]) {
  return requestClient.get<CouponTemplateRespVO[]>(
    `/promotion/coupon-template/list?ids=${ids.join(',')}`,
  );
}

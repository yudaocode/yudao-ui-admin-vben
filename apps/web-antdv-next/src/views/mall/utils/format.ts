import type { CouponTemplateRespVO } from '#/api/mall/promotion/coupon/coupon-template';
import type { SeckillConfigRespVO } from '#/api/mall/promotion/seckill/seckill-config';

import {
  CouponTemplateValidityTypeEnum,
  PromotionDiscountTypeEnum,
} from '@vben/constants';
import { formatDate, formatFenToYuan } from '@vben/utils';

/** 格式化【优惠金额/折扣】 */
export function discountFormat(
  row: Pick<
    CouponTemplateRespVO,
    'discountPercent' | 'discountPrice' | 'discountType'
  >,
) {
  if (row.discountType === PromotionDiscountTypeEnum.PRICE.type) {
    return `¥${formatFenToYuan(row.discountPrice)}`;
  }
  if (row.discountType === PromotionDiscountTypeEnum.PERCENT.type) {
    return `${row.discountPercent}%`;
  }
  return `未知【${row.discountType}】`;
}

/** 格式化【领取上限】 */
export function takeLimitCountFormat(row: CouponTemplateRespVO) {
  if (row.takeLimitCount) {
    if (row.takeLimitCount === -1) {
      return '无领取限制';
    }
    return `${row.takeLimitCount} 张/人`;
  } else {
    return ' ';
  }
}

/** 格式化【有效期限】 */
export function validityTypeFormat(row: CouponTemplateRespVO) {
  if (row.validityType === CouponTemplateValidityTypeEnum.DATE.type) {
    return `${formatDate(row.validStartTime)} 至 ${formatDate(row.validEndTime)}`;
  }
  if (row.validityType === CouponTemplateValidityTypeEnum.TERM.type) {
    return `领取后第 ${row.fixedStartTerm} - ${row.fixedEndTerm} 天内可用`;
  }
  return `未知【${row.validityType}】`;
}

/** 格式化【totalCount】 */
export function totalCountFormat(row: CouponTemplateRespVO) {
  if (row.totalCount === -1) {
    return '不限制';
  }
  return `${row.totalCount}`;
}

/** 格式化【剩余数量】 */
export function remainedCountFormat(row: CouponTemplateRespVO) {
  if (row.totalCount === -1) {
    return '不限制';
  }
  return `${row.totalCount - row.takeCount}`;
}

/** 格式化【最低消费】 */
export function usePriceFormat(row: CouponTemplateRespVO) {
  return `¥${formatFenToYuan(row.usePrice)}`;
}

/** 格式化配置名称 */
export function formatConfigNames(
  configList: SeckillConfigRespVO[],
  configId: number | string,
): string {
  const config = configList.find((item) => item.id === configId);
  return config === null || config === undefined
    ? ''
    : `${config.name}[${config.startTime} ~ ${config.endTime}]`;
}

/** 格式化秒杀价格 */
export function formatSeckillPrice(products: any[]): string {
  if (!products || products.length === 0) {
    return '￥0.00';
  }
  const seckillPrice = Math.min(...products.map((item) => item.seckillPrice));
  return `￥${formatFenToYuan(seckillPrice)}`;
}

/** 格式化活动时间范围：起止都有值时展示 */
export function formatTimeRange(
  startTime: Date | number | string | undefined,
  endTime: Date | number | string | undefined,
): string {
  if (startTime && endTime) {
    return `${formatDate(startTime, 'YYYY-MM-DD')} 至 ${formatDate(endTime, 'YYYY-MM-DD')}`;
  }
  return '';
}

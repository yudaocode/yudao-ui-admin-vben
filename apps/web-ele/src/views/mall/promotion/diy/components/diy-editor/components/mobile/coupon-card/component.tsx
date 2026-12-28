/*  eslint-disable vue/one-component-per-file */
import type { CouponTemplateRespVO } from '#/api/mall/promotion/coupon/coupon-template';

import { defineComponent } from 'vue';

import {
  CouponTemplateValidityTypeEnum,
  PromotionDiscountTypeEnum,
} from '@vben/constants';
import { formatDate, formatFenToYuan, percentToDiscount } from '@vben/utils';

/** 有效期 */
export const CouponValidTerm = defineComponent({
  name: 'CouponValidTerm',
  props: {
    coupon: {
      type: Object as () => CouponTemplateRespVO,
      required: true,
    },
  },
  setup(props) {
    const coupon = props.coupon;
    const text =
      coupon.validityType === CouponTemplateValidityTypeEnum.DATE.type
        ? `有效期：${formatDate(coupon.validStartTime, 'YYYY-MM-DD')} 至 ${formatDate(
            coupon.validEndTime,
            'YYYY-MM-DD',
          )}`
        : `领取后第 ${coupon.fixedStartTerm} - ${coupon.fixedEndTerm} 天内可用`;
    return () => <div>{text}</div>;
  },
});

/** 优惠值 */
export const CouponDiscount = defineComponent({
  name: 'CouponDiscount',
  props: {
    coupon: {
      type: Object as () => CouponTemplateRespVO,
      required: true,
    },
  },
  setup(props) {
    const coupon = props.coupon;
    // 折扣：缺少折扣百分比时不展示
    let value =
      coupon.discountPercent == null
        ? ''
        : `${percentToDiscount(coupon.discountPercent)}`;
    let suffix = coupon.discountPercent == null ? '' : ' 折';
    // 满减
    if (coupon.discountType === PromotionDiscountTypeEnum.PRICE.type) {
      value = formatFenToYuan(coupon.discountPrice);
      suffix = ' 元';
    }
    return () => (
      <div>
        <span class={'text-20px font-bold'}>{value}</span>
        <span>{suffix}</span>
      </div>
    );
  },
});

/** 优惠描述 */
export const CouponDiscountDesc = defineComponent({
  name: 'CouponDiscountDesc',
  props: {
    coupon: {
      type: Object as () => CouponTemplateRespVO,
      required: true,
    },
  },
  setup(props) {
    const coupon = props.coupon;
    // 使用条件
    const useCondition =
      coupon.usePrice > 0 ? `满${formatFenToYuan(coupon.usePrice)}元，` : '';
    // 优惠描述
    let discountDesc = '';
    if (coupon.discountType === PromotionDiscountTypeEnum.PRICE.type) {
      discountDesc = `减${formatFenToYuan(coupon.discountPrice)}元`;
    } else if (coupon.discountPercent != null) {
      discountDesc = `打${percentToDiscount(coupon.discountPercent)}折`;
    }
    return () => (
      <div>
        <span>{useCondition}</span>
        <span>{discountDesc}</span>
      </div>
    );
  },
});

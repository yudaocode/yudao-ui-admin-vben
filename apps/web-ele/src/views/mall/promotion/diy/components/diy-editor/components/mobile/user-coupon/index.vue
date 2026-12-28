<!-- 用户卡券 -->
<script setup lang="ts">
import type { UserCouponProperty } from './config';

import { ElImage } from 'element-plus';

defineOptions({ name: 'UserCoupon' });

defineProps<{ property: UserCouponProperty }>();
</script>
<template>
  <ElImage
    src="https://shopro.sheepjs.com/admin/static/images/shop/decorate/couponCardStyle.png"
  />
</template>

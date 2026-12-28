<!-- 用户卡券 -->
<script setup lang="ts">
import type { UserCouponProperty } from './config';

import { Image } from 'antdv-next';

defineOptions({ name: 'UserCoupon' });

defineProps<{ property: UserCouponProperty }>();
</script>
<template>
  <Image
    src="https://shopro.sheepjs.com/admin/static/images/shop/decorate/couponCardStyle.png"
    :preview="false"
  />
</template>

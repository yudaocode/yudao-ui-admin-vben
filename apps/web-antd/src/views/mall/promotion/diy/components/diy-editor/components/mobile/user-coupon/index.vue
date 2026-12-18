<!-- 用户卡券 -->
<script setup lang="ts">
import type { UserCouponProperty } from './config';

import { Image } from 'ant-design-vue';

defineOptions({ name: 'UserCoupon' });

defineProps<{ property: UserCouponProperty }>();
</script>
<template>
  <Image
    src="https://shopro.sheepjs.com/admin/static/images/shop/decorate/couponCardStyle.png"
    :preview="false"
  />
</template>

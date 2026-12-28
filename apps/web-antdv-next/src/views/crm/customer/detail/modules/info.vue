<script lang="ts" setup>
import type { CrmCustomerRespVO } from '#/api/crm/customer';

import { Divider } from 'antdv-next';

import { useDescription } from '#/components/description';
import { useFollowUpDetailSchema } from '#/views/crm/followup/data';

import { useDetailBaseSchema } from '../data';

defineProps<{
  customer: Partial<CrmCustomerRespVO>; // 客户信息
}>();

const [BaseDescriptions] = useDescription({
  title: '基本信息',
  bordered: false,
  column: 4,
  classes: { root: 'mx-4' },
  schema: useDetailBaseSchema(),
});

const [SystemDescriptions] = useDescription({
  title: '系统信息',
  bordered: false,
  column: 3,
  classes: { root: 'mx-4' },
  schema: useFollowUpDetailSchema(),
});
</script>

<template>
  <div>
    <BaseDescriptions :data="customer" />
    <Divider />
    <SystemDescriptions :data="customer" />
  </div>
</template>

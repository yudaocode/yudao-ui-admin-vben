<script lang="ts" setup>
import type { CrmReceivablePlanRespVO } from '#/api/crm/receivable/plan';

import { Divider } from 'antdv-next';

import { useDescription } from '#/components/description';

import { useDetailBaseSchema, useDetailSystemSchema } from '../data';

defineProps<{
  receivablePlan: Partial<CrmReceivablePlanRespVO>; // 收款计划信息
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
  schema: useDetailSystemSchema(),
});
</script>

<template>
  <div>
    <BaseDescriptions :data="receivablePlan" />
    <Divider />
    <SystemDescriptions :data="receivablePlan" />
  </div>
</template>

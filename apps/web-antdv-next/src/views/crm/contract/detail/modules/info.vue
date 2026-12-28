<script lang="ts" setup>
import type { CrmContractRespVO } from '#/api/crm/contract';

import { Divider } from 'antdv-next';

import { useDescription } from '#/components/description';
import { useFollowUpDetailSchema } from '#/views/crm/followup/data';

import { useDetailBaseSchema } from '../data';

defineProps<{
  contract: Partial<CrmContractRespVO>; // 合同信息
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
    <BaseDescriptions :data="contract" />
    <Divider />
    <SystemDescriptions :data="contract" />
  </div>
</template>

<script lang="ts" setup>
import type { CrmContactRespVO } from '#/api/crm/contact';

import { Divider } from 'antdv-next';

import { useDescription } from '#/components/description';
import { useFollowUpDetailSchema } from '#/views/crm/followup/data';

import { useDetailBaseSchema } from '../data';

defineProps<{
  contact: Partial<CrmContactRespVO>;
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
    <BaseDescriptions :data="contact" />
    <Divider />
    <SystemDescriptions :data="contact" />
  </div>
</template>

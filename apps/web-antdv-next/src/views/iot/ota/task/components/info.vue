<script lang="ts" setup>
import type { IotOtaTaskRespVO } from '#/api/iot/ota/task';

import { Card } from 'antdv-next';

import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

defineProps<{
  loading?: boolean;
  task?: IotOtaTaskRespVO;
}>();

const [Description] = useDescription({
  bordered: true,
  column: 3,
  schema: useDetailSchema(),
});
</script>

<template>
  <Card title="任务信息" :loading="loading">
    <Description :data="task" />
  </Card>
</template>

<!-- 告警配置组件 -->
<script setup lang="ts">
import { FormItem } from 'antdv-next';

import { AlertConfigSelect } from '#/views/iot/alert/config/components';

defineOptions({ name: 'AlertConfig' });

const modelValue = defineModel<number>();
</script>

<template>
  <div class="w-full">
    <FormItem label="告警配置" required>
      <AlertConfigSelect v-model="modelValue" allow-clear />
    </FormItem>
  </div>
</template>

<!-- 告警配置组件 -->
<script setup lang="ts">
import { ElFormItem } from 'element-plus';

import { AlertConfigSelect } from '#/views/iot/alert/config/components';

defineOptions({ name: 'AlertConfig' });

const modelValue = defineModel<number>();
</script>

<template>
  <div class="w-full">
    <ElFormItem label="告警配置" required>
      <AlertConfigSelect v-model="modelValue" clearable />
    </ElFormItem>
  </div>
</template>

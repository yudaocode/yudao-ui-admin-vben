<!-- 告警配置组件 -->
<script setup lang="ts">
import { Form } from 'ant-design-vue';

import { AlertConfigSelect } from '#/views/iot/alert/config/components';

defineOptions({ name: 'AlertConfig' });

const modelValue = defineModel<number>();
</script>

<template>
  <div class="w-full">
    <Form.Item label="告警配置" required>
      <AlertConfigSelect v-model="modelValue" allow-clear />
    </Form.Item>
  </div>
</template>

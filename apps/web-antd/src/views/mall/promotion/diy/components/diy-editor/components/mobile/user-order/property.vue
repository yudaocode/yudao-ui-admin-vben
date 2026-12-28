<!-- 用户订单属性面板 -->
<script setup lang="ts">
import type { UserOrderProperty } from './config';

import { useVModel } from '@vueuse/core';

import ComponentContainerProperty from '../../component-container-property.vue';

defineOptions({ name: 'UserOrderProperty' });

const props = defineProps<{ modelValue: UserOrderProperty }>();

const emit = defineEmits<{ 'update:modelValue': [value: UserOrderProperty] }>();

const formData = useVModel(props, 'modelValue', emit);
</script>

<template>
  <ComponentContainerProperty v-model="formData.style" />
</template>

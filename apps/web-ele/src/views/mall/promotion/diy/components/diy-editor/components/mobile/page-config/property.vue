<!-- 页面设置属性面板 -->
<script setup lang="ts">
import type { PageConfigProperty } from './config';

import { useVModel } from '@vueuse/core';
import { ElForm, ElFormItem, ElInput } from 'element-plus';

import { ImageUpload as UploadImg } from '#/components/upload';
import ColorInput from '#/views/mall/promotion/diy/components/color-input/index.vue';

defineOptions({ name: 'PageConfigProperty' });

const props = defineProps<{ modelValue: PageConfigProperty }>();

const emit = defineEmits<{
  'update:modelValue': [value: PageConfigProperty];
}>();

const formData = useVModel(props, 'modelValue', emit);
</script>

<template>
  <ElForm label-width="80px" :model="formData">
    <ElFormItem label="页面描述" prop="description">
      <ElInput
        v-model="formData!.description"
        type="textarea"
        placeholder="用户通过微信分享给朋友时，会自动显示页面描述"
      />
    </ElFormItem>
    <ElFormItem label="背景颜色" prop="backgroundColor">
      <ColorInput v-model="formData!.backgroundColor" />
    </ElFormItem>
    <ElFormItem label="背景图片" prop="backgroundImage">
      <UploadImg
        v-model="formData!.backgroundImage"
        :limit="1"
        :show-description="false"
      >
        <template #tip>建议宽度 750px</template>
      </UploadImg>
    </ElFormItem>
  </ElForm>
</template>

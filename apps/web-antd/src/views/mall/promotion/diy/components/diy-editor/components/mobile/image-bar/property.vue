<!-- 图片展示属性面板 -->
<script setup lang="ts">
import type { ImageBarProperty } from './config';

import { useVModel } from '@vueuse/core';
import { Form, FormItem } from 'ant-design-vue';

import { ImageUpload as UploadImg } from '#/components/upload';
import AppLinkInput from '#/views/mall/promotion/diy/components/app-link-input/index.vue';

import ComponentContainerProperty from '../../component-container-property.vue';

defineOptions({ name: 'ImageBarProperty' });

const props = defineProps<{ modelValue: ImageBarProperty }>();

const emit = defineEmits<{ 'update:modelValue': [value: ImageBarProperty] }>();

const formData = useVModel(props, 'modelValue', emit);
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <Form
      :label-col="{ span: 6 }"
      :wrapper-col="{ span: 18 }"
      :model="formData"
    >
      <FormItem label="上传图片" name="imgUrl">
        <UploadImg
          v-model="formData.imgUrl"
          draggable="false"
          height="80px"
          width="100%"
          class="min-w-20"
          :show-description="false"
        >
          <!-- TODO @芋艿：这里不提示；是不是组件得封装下；-->
          <template #tip> 建议宽度750 </template>
        </UploadImg>
      </FormItem>
      <FormItem label="链接" name="url">
        <AppLinkInput v-model="formData.url" />
      </FormItem>
    </Form>
  </ComponentContainerProperty>
</template>

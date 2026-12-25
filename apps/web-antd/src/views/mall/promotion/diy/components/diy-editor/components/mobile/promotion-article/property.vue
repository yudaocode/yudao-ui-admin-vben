<!-- 营销文章属性面板 -->
<script setup lang="ts">
import type { PromotionArticleProperty } from './config';

import { useVModel } from '@vueuse/core';
import { Form, FormItem } from 'ant-design-vue';

import { ArticleSelect } from '#/views/mall/promotion/article/components';

import ComponentContainerProperty from '../../component-container-property.vue';

defineOptions({ name: 'PromotionArticleProperty' });

const props = defineProps<{ modelValue: PromotionArticleProperty }>();

const emit = defineEmits<{
  'update:modelValue': [value: PromotionArticleProperty];
}>();
const formData = useVModel(props, 'modelValue', emit);
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <Form
      :label-col="{ span: 6 }"
      :wrapper-col="{ span: 18 }"
      :model="formData"
    >
      <FormItem label="文章" name="id">
        <ArticleSelect
          v-model="formData.id"
          placeholder="请选择文章"
          class="w-full"
        />
      </FormItem>
    </Form>
  </ComponentContainerProperty>
</template>

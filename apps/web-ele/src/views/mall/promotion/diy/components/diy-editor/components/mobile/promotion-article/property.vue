<!-- 营销文章属性面板 -->
<script setup lang="ts">
import type { PromotionArticleProperty } from './config';

import { useVModel } from '@vueuse/core';
import { ElForm, ElFormItem } from 'element-plus';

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
    <ElForm label-width="40px" :model="formData">
      <ElFormItem label="文章" prop="id">
        <ArticleSelect
          v-model="formData.id"
          placeholder="请选择文章"
          class="w-full"
        />
      </ElFormItem>
    </ElForm>
  </ComponentContainerProperty>
</template>

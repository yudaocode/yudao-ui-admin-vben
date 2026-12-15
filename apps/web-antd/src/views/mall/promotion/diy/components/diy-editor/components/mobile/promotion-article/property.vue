<script setup lang="ts">
import type { PromotionArticleProperty } from './config';

import type { ArticleRespVO } from '#/api/mall/promotion/article';

import { onMounted, ref } from 'vue';

import { useVModel } from '@vueuse/core';
import { Form, FormItem, Select } from 'ant-design-vue';

import { getArticlePage } from '#/api/mall/promotion/article';

import ComponentContainerProperty from '../../component-container-property.vue';

/** 营销文章属性面板 */
defineOptions({ name: 'PromotionArticleProperty' });

const props = defineProps<{ modelValue: PromotionArticleProperty }>();

const emit = defineEmits<{
  'update:modelValue': [value: PromotionArticleProperty];
}>();
const formData = useVModel(props, 'modelValue', emit);

const articles = ref<ArticleRespVO[]>([]);
const loading = ref(false);

/** 查询文章列表 */
async function queryArticleList(title?: string) {
  loading.value = true;
  try {
    const { list } = await getArticlePage({
      title,
      pageNo: 1,
      pageSize: 10,
    });
    articles.value = list;
  } finally {
    loading.value = false;
  }
}

/** 初始化 */
onMounted(() => {
  queryArticleList();
});
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <Form
      :label-col="{ span: 6 }"
      :wrapper-col="{ span: 18 }"
      :model="formData"
    >
      <FormItem label="文章" name="id">
        <Select
          v-model:value="formData.id"
          placeholder="请选择文章"
          class="w-full"
          :show-search="true"
          :loading="loading"
          :options="
            articles.map((item: any) => ({ label: item.title, value: item.id }))
          "
          @search="queryArticleList"
        />
      </FormItem>
    </Form>
  </ComponentContainerProperty>
</template>

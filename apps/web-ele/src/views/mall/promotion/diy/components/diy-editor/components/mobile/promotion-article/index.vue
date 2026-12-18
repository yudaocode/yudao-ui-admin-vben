<!-- 营销文章 -->
<script setup lang="ts">
import type { PromotionArticleProperty } from './config';

import type { ArticleRespVO } from '#/api/mall/promotion/article';

import { ref, watch } from 'vue';

import { getArticle } from '#/api/mall/promotion/article';

defineOptions({ name: 'PromotionArticle' });

const props = defineProps<{ property: PromotionArticleProperty }>();

const article = ref<ArticleRespVO>(); // 营销文章

watch(
  () => props.property.id,
  async () => {
    if (props.property.id) {
      article.value = await getArticle(props.property.id);
    }
  },
  {
    immediate: true,
  },
);
</script>
<template>
  <div class="min-h-[30px]" v-dompurify-html="article?.content"></div>
</template>

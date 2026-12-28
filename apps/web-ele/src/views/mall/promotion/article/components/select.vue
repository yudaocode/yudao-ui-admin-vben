<!-- 营销文章选择器：按标题远程搜索 -->
<script lang="ts" setup>
import type { ArticleRespVO } from '#/api/mall/promotion/article';

import { onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getArticlePage } from '#/api/mall/promotion/article';

defineOptions({ name: 'PromotionArticleSelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 营销文章编号

const loading = ref(false);
const list = ref<ArticleRespVO[]>([]); // 当前关键字匹配的文章

/** 按标题查询文章，只取前 10 条 */
async function getArticleList(title?: string) {
  loading.value = true;
  try {
    const data = await getArticlePage({ title, pageNo: 1, pageSize: 10 });
    list.value = data.list;
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(...args: [value?: number]) {
  const id = args.length > 0 ? args[0] : modelValue.value;
  return list.value.find((article) => article.id === id)?.title ?? '';
}

/** 初始化 */
onMounted(getArticleList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :loading="loading"
    :remote-method="getArticleList"
    filterable
    remote
  >
    <ElOption
      v-for="article in list"
      :key="article.id"
      :label="article.title"
      :value="article.id"
    />
  </ElSelect>
</template>

<!-- AI 短剧我的项目页：新建、编辑项目跳转到独立路由的项目表单，公开项目在独立的短剧市场 -->
<script lang="ts" setup>
import { onActivated, ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';

import DramaProjectMyList from './modules/project-list.vue';

defineOptions({ name: 'AiDrama' });

const router = useRouter();

const myListRef = ref<InstanceType<typeof DramaProjectMyList>>(); // 我的项目
let activated = false; // 是否已激活过：首次激活时列表已自行加载

/** 新增或编辑短剧项目：同一个独立路由的项目表单，可刷新、返回 */
function handleForm(id?: number) {
  if (id) {
    router.push({ name: 'AiDramaProject', params: { id } });
  } else {
    router.push({ name: 'AiDramaProjectCreate' });
  }
}

/** 打开短剧市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function openMarket() {
  router.push({ name: 'AiDramaMarket' });
}

/** 从项目表单返回时，刷新列表 */
onActivated(() => {
  if (!activated) {
    activated = true;
    return;
  }
  myListRef.value?.getList();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 短剧制作" url="https://doc.iocoder.cn/ai/drama/" />
    </template>
    <!-- 「新建项目」「短剧市场」在我的项目的工具栏，与其它列表的新增入口一致 -->
    <DramaProjectMyList
      ref="myListRef"
      @create="handleForm()"
      @edit="handleForm"
      @market="openMarket"
    />
  </Page>
</template>

<!-- 图片市场页：展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script lang="ts" setup>
import type { AiImageRespVO } from '#/api/ai/creation/image';

import { onMounted, reactive, ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElCard, ElEmpty, ElPagination } from 'element-plus';

import { getImageMarketPage } from '#/api/ai/creation/image';

import { ImageCard, ImageDetail } from '../components';

defineOptions({ name: 'AiImageMarket' });

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: ImageDetail,
  destroyOnClose: true,
});

const loading = ref(true);
const list = ref<AiImageRespVO[]>([]);
const total = ref(0);
const queryParams = reactive({ pageNo: 1, pageSize: 10 });

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true;
  try {
    const data = await getImageMarketPage(queryParams);
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

/** 查看图片详情 */
function handleDetail(image: AiImageRespVO) {
  detailModalApi.setData({ id: image.id, scope: 'public' }).open();
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 图片生成" url="https://doc.iocoder.cn/ai/image/" />
    </template>
    <ElCard>
      <div v-loading="loading" class="min-h-[200px]">
        <ElEmpty
          v-if="!loading && list.length === 0"
          description="暂无公开作品"
          class="pt-10"
        />
        <div
          v-else
          class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4"
        >
          <ImageCard
            v-for="item in list"
            :key="item.id"
            :image="item"
            scope="public"
            @detail="handleDetail"
          />
        </div>
      </div>
      <!-- 分页 -->
      <div class="flex justify-end pt-4">
        <ElPagination
          v-model:current-page="queryParams.pageNo"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          :page-sizes="[10, 20, 30, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleRefresh()"
          @current-change="handleRefresh()"
        />
      </div>
    </ElCard>

    <!-- 详情 -->
    <DetailModal />
  </Page>
</template>

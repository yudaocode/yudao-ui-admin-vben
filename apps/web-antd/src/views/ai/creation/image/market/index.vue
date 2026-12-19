<!-- 图片市场页：展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script lang="ts" setup>
import type { AiImageRespVO } from '#/api/ai/creation/image';

import { onMounted, reactive, ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { Card, Empty, Pagination, Spin } from 'ant-design-vue';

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
    <Card>
      <Spin :spinning="loading">
        <div class="min-h-[200px]">
          <Empty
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
      </Spin>
      <!-- 分页 -->
      <div class="flex justify-end pt-4">
        <Pagination
          v-model:current="queryParams.pageNo"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          :show-total="(value: number) => `共 ${value} 条`"
          show-size-changer
          @change="() => handleRefresh()"
        />
      </div>
    </Card>

    <!-- 详情 -->
    <DetailModal />
  </Page>
</template>

<script lang="ts" setup>
import type { AiImageApi } from '#/api/ai1/creation/image';

import { onMounted, reactive, ref } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';

import { Card, Empty, Pagination, Spin } from 'ant-design-vue';

import { getImageMarketPage } from '#/api/ai1/creation/image';

import ImageCard from '../my/modules/card.vue';
import Detail from '../my/modules/detail.vue';

/** AI 绘图：图片市场，展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 */
defineOptions({ name: 'AiImageMarket' });

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: Detail,
  destroyOnClose: true,
});

const loading = ref(true); // 列表的加载中
const list = ref<AiImageApi.Image[]>([]); // 列表的数据
const total = ref(0); // 列表的总数
const queryParams = reactive({ pageNo: 1, pageSize: 10 });

/** 查询列表 */
async function getList() {
  loading.value = true;
  try {
    const data = await getImageMarketPage(queryParams);
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

/** 详情 */
function handleDetail(image: AiImageApi.Image) {
  detailModalApi.setData({ id: image.id, scope: 'public' }).open();
}

/** 初始化 */
onMounted(() => {
  getList();
});
</script>

<template>
  <Page auto-content-height>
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
          @change="() => getList()"
        />
      </div>
    </Card>

    <!-- 详情 -->
    <DetailModal />
  </Page>
</template>

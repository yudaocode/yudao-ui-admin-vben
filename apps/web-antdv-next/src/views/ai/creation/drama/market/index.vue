<!-- AI 短剧市场页：展示管理员公开的成片；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script lang="ts" setup>
import type { AiDramaPublicRespVO } from '#/api/ai/creation/drama/project';

import { onMounted, reactive, ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { formatSeconds } from '@vben/utils';

import {
  Button,
  Card,
  Empty,
  Form,
  FormItem,
  Input,
  Pagination,
  Select,
  Spin,
} from 'antdv-next';

import { getDramaProjectMarketPage } from '#/api/ai/creation/drama/project';
import { DRAMA_ASPECT_RATIOS, DRAMA_DURATION_TYPES } from '#/views/ai/utils';

import DramaProjectPublicDetail from './modules/detail.vue';

defineOptions({ name: 'AiDramaMarket' });

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: DramaProjectPublicDetail,
  destroyOnClose: true,
});

const loading = ref(true);
const list = ref<AiDramaPublicRespVO[]>([]);
const total = ref(0);
const ASPECT_RATIO_OPTIONS = DRAMA_ASPECT_RATIOS.map((item) => ({
  label: item,
  value: item,
})); // 画幅选项
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  keyword: undefined as string | undefined,
  aspectRatio: undefined as string | undefined,
  durationType: undefined as number | undefined,
});

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true;
  try {
    const data = await getDramaProjectMarketPage(queryParams);
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

/** 搜索：回到第一页 */
function handleQuery() {
  queryParams.pageNo = 1;
  handleRefresh();
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.keyword = undefined;
  queryParams.aspectRatio = undefined;
  queryParams.durationType = undefined;
  handleQuery();
}

/** 查看短剧详情 */
function handleDetail(item: AiDramaPublicRespVO) {
  detailModalApi.setData({ id: item.id }).open();
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 短剧制作" url="https://doc.iocoder.cn/ai/drama/" />
    </template>
    <div class="flex h-full flex-col gap-2 overflow-hidden">
      <!-- 搜索工作栏 -->
      <Card class="flex-shrink-0" :styles="{ body: { padding: '12px 16px' } }">
        <Form layout="inline" :model="queryParams">
          <FormItem label="关键词">
            <Input
              v-model:value="queryParams.keyword"
              placeholder="请输入名称、画风"
              allow-clear
              class="!w-[240px]"
              @press-enter="handleQuery"
            />
          </FormItem>
          <FormItem label="画幅">
            <Select
              v-model:value="queryParams.aspectRatio"
              :options="ASPECT_RATIO_OPTIONS"
              placeholder="请选择画幅"
              allow-clear
              class="!w-[240px]"
            />
          </FormItem>
          <FormItem label="时长">
            <Select
              v-model:value="queryParams.durationType"
              :options="DRAMA_DURATION_TYPES"
              placeholder="请选择时长"
              allow-clear
              class="!w-[240px]"
            />
          </FormItem>
          <FormItem>
            <Button type="primary" class="mr-2" @click="handleQuery">
              <template #icon>
                <IconifyIcon icon="lucide:search" class="mr-1 inline-block" />
              </template>
              搜索
            </Button>
            <Button @click="handleReset">
              <template #icon>
                <IconifyIcon
                  icon="lucide:rotate-ccw"
                  class="mr-1 inline-block"
                />
              </template>
              重置
            </Button>
          </FormItem>
        </Form>
      </Card>

      <!-- 列表 -->
      <Card
        class="min-h-0 flex-1"
        :styles="{
          body: {
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
          },
        }"
      >
        <div class="min-h-0 flex-1 overflow-auto">
          <Spin :spinning="loading">
            <div class="min-h-[200px]">
              <Empty
                v-if="!loading && list.length === 0"
                description="暂无公开的短剧"
                class="pt-10"
              />
              <div
                class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4"
              >
                <Card
                  v-for="item in list"
                  :key="item.id"
                  hoverable
                  :styles="{ body: { padding: 0 } }"
                  @click="handleDetail(item)"
                >
                  <div class="relative aspect-[3/4] overflow-hidden bg-black">
                    <video
                      :src="item.composeFileUrl"
                      preload="metadata"
                      muted
                      class="size-full object-contain"
                    ></video>
                    <span
                      class="absolute bottom-1.5 right-1.5 rounded bg-black/60 px-1.5 text-xs text-white"
                    >
                      {{ formatSeconds(item.composeDuration) }}
                    </span>
                  </div>
                  <div class="p-2.5">
                    <div class="truncate font-medium" :title="item.name">
                      {{ item.name }}
                    </div>
                    <div
                      class="mt-1 flex justify-between text-xs text-gray-500"
                    >
                      <span class="truncate">{{ item.userNickname }}</span>
                      <span v-if="item.aspectRatio">
                        {{ item.aspectRatio }}
                      </span>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </Spin>
        </div>
        <!-- 分页 -->
        <div class="flex flex-shrink-0 justify-end pt-3">
          <Pagination
            v-model:current="queryParams.pageNo"
            v-model:page-size="queryParams.pageSize"
            :total="total"
            :show-total="(count: number) => `共 ${count} 条`"
            show-size-changer
            @change="() => handleRefresh()"
          />
        </div>
      </Card>
    </div>

    <!-- 详情 -->
    <DetailModal />
  </Page>
</template>

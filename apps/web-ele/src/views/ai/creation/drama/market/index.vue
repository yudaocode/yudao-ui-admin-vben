<!-- AI 短剧市场页：展示管理员公开的成片；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script lang="ts" setup>
import type { AiDramaPublicRespVO } from '#/api/ai/creation/drama/project';

import { onMounted, reactive, ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { formatSeconds } from '@vben/utils';

import {
  ElButton,
  ElCard,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElPagination,
  ElSelect,
} from 'element-plus';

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
      <ElCard class="flex-shrink-0" :body-style="{ padding: '12px 16px' }">
        <ElForm inline :model="queryParams" class="-mb-[18px]">
          <ElFormItem label="关键词">
            <ElInput
              v-model="queryParams.keyword"
              placeholder="请输入名称、画风"
              clearable
              class="!w-[240px]"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="画幅">
            <ElSelect
              v-model="queryParams.aspectRatio"
              placeholder="请选择画幅"
              clearable
              class="!w-[240px]"
            >
              <ElOption
                v-for="item in DRAMA_ASPECT_RATIOS"
                :key="item"
                :label="item"
                :value="item"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="时长">
            <ElSelect
              v-model="queryParams.durationType"
              placeholder="请选择时长"
              clearable
              class="!w-[240px]"
            >
              <ElOption
                v-for="item in DRAMA_DURATION_TYPES"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem>
            <ElButton type="primary" @click="handleQuery">
              <IconifyIcon icon="ep:search" class="mr-1" />
              搜索
            </ElButton>
            <ElButton @click="handleReset">
              <IconifyIcon icon="ep:refresh" class="mr-1" />
              重置
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ElCard>

      <!-- 列表 -->
      <ElCard
        class="min-h-0 flex-1"
        :body-style="{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }"
      >
        <div class="min-h-0 flex-1 overflow-auto">
          <div v-loading="loading" class="min-h-[200px]">
            <ElEmpty
              v-if="!loading && list.length === 0"
              description="暂无公开的短剧"
              class="pt-10"
            />
            <div
              class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4"
            >
              <ElCard
                v-for="item in list"
                :key="item.id"
                shadow="hover"
                :body-style="{ padding: 0 }"
                class="cursor-pointer"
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
                  <div class="mt-1 flex justify-between text-xs text-gray-500">
                    <span class="truncate">{{ item.userNickname }}</span>
                    <span v-if="item.aspectRatio">{{ item.aspectRatio }}</span>
                  </div>
                </div>
              </ElCard>
            </div>
          </div>
        </div>
        <!-- 分页 -->
        <div class="flex flex-shrink-0 justify-end pt-3">
          <ElPagination
            v-model:current-page="queryParams.pageNo"
            v-model:page-size="queryParams.pageSize"
            :page-sizes="[10, 20, 30, 50]"
            :total="total"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleRefresh"
            @current-change="handleRefresh"
          />
        </div>
      </ElCard>
    </div>

    <!-- 详情 -->
    <DetailModal />
  </Page>
</template>

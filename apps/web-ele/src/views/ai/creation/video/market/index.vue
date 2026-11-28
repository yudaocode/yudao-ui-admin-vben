<script lang="ts" setup>
import type { AiVideoApi } from '#/api/ai/creation/video';

import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import { ElInput, ElOption, ElPagination, ElSelect } from 'element-plus';

import { getVideoPublicPage } from '#/api/ai/creation/video';

import DetailModal from '../index/modules/detail.vue';
import VideoList from '../index/modules/video-list.vue';
import { setPendingSameId } from '../same';

/** AI 视频：视频市场（独立隐藏路由，从工作台「视频市场」按钮进入） */
defineOptions({ name: 'AiVideoMarket' });

const router = useRouter();

const [Detail, detailApi] = useVbenModal({
  connectedComponent: DetailModal,
  destroyOnClose: true,
});

const loading = ref(false); // 列表的加载中
const list = ref<AiVideoApi.Video[]>([]); // 列表的数据
const total = ref(0); // 列表的总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  type: undefined as number | undefined,
  prompt: undefined as string | undefined,
});
let requestId = 0; // 请求序号：只采用最后一次请求的结果

/** 查询公开作品 */
async function getList() {
  const currentRequestId = ++requestId;
  loading.value = true;
  try {
    const data = await getVideoPublicPage(queryParams);
    if (currentRequestId !== requestId) {
      return;
    }
    list.value = data.list;
    total.value = data.total;
  } finally {
    if (currentRequestId === requestId) {
      loading.value = false;
    }
  }
}

/** 搜索：回到第 1 页 */
function handleSearch() {
  queryParams.pageNo = 1;
  getList();
}

/** 详情 */
function openDetail(item: AiVideoApi.Video) {
  detailApi.setData({ id: item.id }).open();
}

/** 做同款：记下作品编号后回到视频工作台，由工作台带回左侧表单 */
function handleSame(item: AiVideoApi.Video) {
  setPendingSameId(item.id);
  router.push('/ai/creation/video');
}

/** 初始化 */
onMounted(() => {
  getList();
});
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col rounded-lg bg-card p-4">
      <div class="mb-3 flex items-center justify-between">
        <span class="text-base font-medium">视频市场</span>
        <div class="flex items-center gap-2">
          <ElSelect
            v-model="queryParams.type"
            placeholder="全部类型"
            clearable
            class="!w-[130px]"
            @change="handleSearch"
          >
            <ElOption
              v-for="dict in getDictOptions(DICT_TYPE.AI_VIDEO_TYPE, 'number')"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
          <ElInput
            v-model="queryParams.prompt"
            placeholder="搜索提示词"
            clearable
            class="!w-[200px]"
            @keyup.enter="handleSearch"
            @clear="handleSearch"
          >
            <template #prefix>
              <IconifyIcon icon="ep:search" />
            </template>
          </ElInput>
        </div>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto pr-1">
        <VideoList
          square
          :list="list"
          :loading="loading"
          @detail="openDetail"
          @same="handleSame"
        />
      </div>
      <!-- 分页：固定在作品区右下角，不随列表滚动 -->
      <div class="flex flex-shrink-0 justify-end pt-3">
        <ElPagination
          v-model:current-page="queryParams.pageNo"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          :page-sizes="[10, 20, 30, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="getList"
          @current-change="getList"
        />
      </div>
    </div>

    <!-- 详情 -->
    <Detail @same="handleSame" />
  </Page>
</template>

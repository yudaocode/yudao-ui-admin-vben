<script lang="ts" setup>
import type { AiVideoApi } from '#/api/ai1/creation/video';

import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElCard,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElPagination,
  ElSelect,
} from 'element-plus';

import { getVideoMarketPage } from '#/api/ai1/creation/video';

import DetailModal from '../components/detail.vue';
import VideoList from '../my/modules/video-list.vue';
import { setPendingSameId } from '../same';

/** AI 视频：视频市场，展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 */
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
    const data = await getVideoMarketPage(queryParams);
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

/** 重置搜索 */
function resetQuery() {
  queryParams.prompt = undefined;
  queryParams.type = undefined;
  handleSearch();
}

/** 详情 */
function openDetail(item: AiVideoApi.Video) {
  detailApi.setData({ id: item.id }).open();
}

/** 做同款：记下作品编号后回到视频创作页，由创作页带入左侧表单 */
function handleSame(item: AiVideoApi.Video) {
  setPendingSameId(item.id);
  router.push('/ai1/creation/video');
}

/** 初始化 */
onMounted(() => {
  getList();
});
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col gap-2 overflow-hidden">
      <!-- 搜索工作栏 -->
      <ElCard class="flex-shrink-0" :body-style="{ padding: '12px 16px' }">
        <ElForm inline :model="queryParams" class="-mb-[18px]">
          <ElFormItem label="提示词">
            <ElInput
              v-model="queryParams.prompt"
              placeholder="请输入提示词"
              clearable
              class="!w-[240px]"
              @keyup.enter="handleSearch"
            />
          </ElFormItem>
          <ElFormItem label="类型">
            <ElSelect
              v-model="queryParams.type"
              placeholder="请选择类型"
              clearable
              class="!w-[240px]"
            >
              <ElOption
                v-for="dict in getDictOptions(
                  DICT_TYPE.AI_VIDEO_TYPE,
                  'number',
                )"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem>
            <ElButton type="primary" @click="handleSearch">
              <IconifyIcon icon="ep:search" class="mr-1" />
              搜索
            </ElButton>
            <ElButton @click="resetQuery">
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
      </ElCard>
    </div>

    <!-- 详情 -->
    <Detail @same="handleSame" />
  </Page>
</template>

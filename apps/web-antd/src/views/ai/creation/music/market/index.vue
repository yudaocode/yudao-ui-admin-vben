<script lang="ts" setup>
import type { AiMusicApi } from '#/api/ai/creation/music';

import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page, useVbenDrawer } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Card, Input, Pagination } from 'ant-design-vue';

import { getMusicPublicPage } from '#/api/ai/creation/music';

import DetailDrawer from '../index/modules/detail-drawer.vue';
import MusicList from '../index/modules/music-list.vue';
import MusicPlayer from '../index/modules/music-player.vue';

/** AI 音乐：音乐市场（独立隐藏路由，从工作台「音乐市场」按钮进入） */
defineOptions({ name: 'AiMusicMarket' });

const route = useRoute();

const playerRef = ref<InstanceType<typeof MusicPlayer>>();
const playerState = ref<{ id?: number; playing: boolean }>({
  playing: false,
}); // 播放器状态

const [Detail, detailApi] = useVbenDrawer({
  connectedComponent: DetailDrawer,
  destroyOnClose: true,
});

const loading = ref(false); // 列表的加载中
const list = ref<AiMusicApi.Music[]>([]); // 列表的数据
const total = ref(0); // 列表的总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  title: undefined as string | undefined,
});
let requestId = 0; // 请求序号：只采用最后一次请求的结果

/** 查询公开作品 */
async function getList() {
  const currentRequestId = ++requestId;
  loading.value = true;
  try {
    const data = await getMusicPublicPage(queryParams);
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

/** 清空搜索名称时重新查询 */
function handleTitleChange() {
  if (!queryParams.title) {
    handleSearch();
  }
}

/** 播放：播放列表为当前列表中同状态（已完成）的作品 */
function handlePlay(item: AiMusicApi.Music) {
  playerRef.value?.play(
    item,
    list.value.filter((music) => music.status === item.status),
  );
}

/** 详情 */
function openDetail(item: AiMusicApi.Music) {
  detailApi.setData({ id: item.id }).open();
}

/** 初始化：加载公开作品；复制的分享链接 ?id= 打开对应作品详情（私有或不存在时由后端提示，不打开） */
onMounted(() => {
  getList();
  const id = Number(route.query.id);
  if (id) {
    detailApi.setData({ id }).open();
  }
});
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col overflow-hidden">
      <Card
        class="min-h-0 flex-1"
        :body-style="{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          paddingTop: '8px',
        }"
      >
        <div class="mb-3 flex items-center justify-between">
          <span class="text-base font-medium">音乐市场</span>
          <Input
            v-model:value="queryParams.title"
            placeholder="搜索名称"
            allow-clear
            class="!w-[200px]"
            @press-enter="handleSearch"
            @change="handleTitleChange"
          >
            <template #prefix>
              <IconifyIcon icon="lucide:search" />
            </template>
          </Input>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto pr-1">
          <MusicList
            square
            :list="list"
            :loading="loading"
            :current-id="playerState.id"
            :playing="playerState.playing"
            @play="handlePlay"
            @detail="openDetail"
          />
        </div>
        <div class="flex justify-end pt-3">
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

      <!-- 底：播放器 -->
      <MusicPlayer ref="playerRef" @change="(state) => (playerState = state)" />
    </div>

    <!-- 详情 -->
    <Detail @play="handlePlay" />
  </Page>
</template>

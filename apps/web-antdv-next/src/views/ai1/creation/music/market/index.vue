<script lang="ts" setup>
import type { AiMusicApi } from '#/api/ai1/creation/music';

import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page, useVbenDrawer } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Button, Card, Form, FormItem, Input, Pagination } from 'antdv-next';

import { getMusicMarketPage } from '#/api/ai1/creation/music';

import DetailDrawer from '../my/modules/detail-drawer.vue';
import MusicList from '../my/modules/music-list.vue';
import MusicPlayer from '../my/modules/music-player.vue';

/** AI 音乐：音乐市场，展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 */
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
    const data = await getMusicMarketPage(queryParams);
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
  queryParams.title = undefined;
  handleSearch();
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
    <div class="flex h-full flex-col gap-2 overflow-hidden">
      <!-- 搜索工作栏 -->
      <Card class="flex-shrink-0" :styles="{ body: { padding: '12px 16px' } }">
        <Form layout="inline" :model="queryParams">
          <FormItem label="名称">
            <Input
              v-model:value="queryParams.title"
              placeholder="请输入名称"
              allow-clear
              class="!w-[240px]"
              @press-enter="handleSearch"
            />
          </FormItem>
          <FormItem>
            <Button type="primary" class="mr-2" @click="handleSearch">
              <template #icon>
                <IconifyIcon icon="lucide:search" class="mr-1 inline-block" />
              </template>
              搜索
            </Button>
            <Button @click="resetQuery">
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

      <!-- 列表：在卡片内滚动，底部播放器常驻 -->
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
        <!-- 分页：不随列表滚动 -->
        <div class="flex flex-shrink-0 justify-end pt-3">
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

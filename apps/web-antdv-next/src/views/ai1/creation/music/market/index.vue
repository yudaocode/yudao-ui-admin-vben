<!-- 音乐市场页：展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script lang="ts" setup>
import type { AiMusicRespVO } from '#/api/ai1/creation/music';

import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page, useVbenDrawer } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Button, Card, Form, FormItem, Input, Pagination } from 'antdv-next';

import { getMusicMarketPage } from '#/api/ai1/creation/music';

import { MusicDetailDrawer, MusicList, MusicPlayer } from '../components';

defineOptions({ name: 'AiMusicMarket' });

const route = useRoute();

const playerRef = ref<InstanceType<typeof MusicPlayer>>();
const playerState = ref<{ id?: number; playing: boolean }>({
  playing: false,
}); // 播放器状态

const [Detail, detailApi] = useVbenDrawer({
  connectedComponent: MusicDetailDrawer,
  destroyOnClose: true,
});

const loading = ref(false);
const list = ref<AiMusicRespVO[]>([]);
const total = ref(0);
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  title: undefined as string | undefined,
});
let requestId = 0; // 请求序号：只采用最后一次请求的结果

/** 刷新列表 */
async function handleRefresh() {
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
function handleQuery() {
  queryParams.pageNo = 1;
  handleRefresh();
}

/** 重置搜索 */
function handleReset() {
  queryParams.title = undefined;
  handleQuery();
}

/** 播放：播放列表为当前列表中同状态（已完成）的作品 */
function handlePlay(item: AiMusicRespVO) {
  playerRef.value?.play(
    item,
    list.value.filter((music) => music.status === item.status),
  );
}

/** 查看音乐详情 */
function handleDetail(item: AiMusicRespVO) {
  detailApi.setData({ id: item.id }).open();
}

/** 初始化：加载公开作品；复制的分享链接 ?id= 打开对应作品详情（私有或不存在时由后端提示，不打开） */
onMounted(() => {
  handleRefresh();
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
              @press-enter="handleQuery"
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
            @detail="handleDetail"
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
            @change="() => handleRefresh()"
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

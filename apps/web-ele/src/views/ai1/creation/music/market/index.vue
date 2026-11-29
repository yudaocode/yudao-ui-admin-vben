<script lang="ts" setup>
import type { AiMusicApi } from '#/api/ai1/creation/music';

import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page, useVbenDrawer } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElCard,
  ElForm,
  ElFormItem,
  ElInput,
  ElPagination,
} from 'element-plus';

import { getMusicMarketPage } from '#/api/ai1/creation/music';

import Detail from '../my/modules/detail-drawer.vue';
import MusicList from '../my/modules/music-list.vue';
import MusicPlayer from '../my/modules/music-player.vue';

/** AI 音乐：音乐市场，展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 */
defineOptions({ name: 'AiMusicMarket' });

const route = useRoute();

const [DetailDrawer, detailDrawerApi] = useVbenDrawer({
  connectedComponent: Detail,
  destroyOnClose: true,
});

const playerRef = ref<InstanceType<typeof MusicPlayer>>();
const playerState = ref<{ id?: number; playing: boolean }>({ playing: false }); // 播放器状态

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

/** 播放：播放列表为当前列表中已完成的作品 */
function handlePlay(item: AiMusicApi.Music) {
  playerRef.value?.play(
    item,
    list.value.filter((music) => music.status === item.status),
  );
}

/** 详情 */
function openDetail(item: AiMusicApi.Music) {
  detailDrawerApi.setData({ id: item.id }).open();
}

/** 初始化：加载公开作品；复制的分享链接 ?id= 打开对应作品详情（私有或不存在时由后端提示，不打开） */
onMounted(() => {
  getList();
  const id = Number(route.query.id);
  if (id) {
    detailDrawerApi.setData({ id }).open();
  }
});
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col gap-2 overflow-hidden">
      <!-- 搜索工作栏 -->
      <ElCard class="flex-shrink-0" :body-style="{ padding: '12px 16px' }">
        <ElForm inline :model="queryParams" class="-mb-[18px]">
          <ElFormItem label="名称">
            <ElInput
              v-model="queryParams.title"
              placeholder="请输入名称"
              clearable
              class="!w-[240px]"
              @keyup.enter="handleSearch"
            />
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

      <!-- 列表：在卡片内滚动，底部播放器常驻 -->
      <ElCard
        class="min-h-0 flex-1"
        :body-style="{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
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

      <!-- 底：播放器 -->
      <MusicPlayer ref="playerRef" @change="(state) => (playerState = state)" />

      <!-- 详情 -->
      <DetailDrawer @play="handlePlay" />
    </div>
  </Page>
</template>

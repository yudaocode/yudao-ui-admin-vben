<script lang="ts" setup>
import type { AiVideoApi } from '#/api/ai1/creation/video';

import {
  computed,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  reactive,
  ref,
} from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE, isAiVideoRunning } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElMessage,
  ElOption,
  ElPagination,
  ElSelect,
} from 'element-plus';

import {
  deleteVideoMy,
  getVideoDetail,
  getVideoMyPage,
} from '#/api/ai1/creation/video';
import { $t } from '#/locales';

import DetailModal from '../components/detail.vue';
import { setPendingSameId, takePendingSameId } from '../same';
import CreatePanel from './modules/create-panel.vue';
import VideoList from './modules/video-list.vue';

/** AI 视频：用户创作页 */
defineOptions({ name: 'AiVideo' });

const route = useRoute();
const router = useRouter();

const POLL_INTERVAL = 5000; // 有未结束作品时的刷新间隔

const createPanelRef = ref<InstanceType<typeof CreatePanel>>();

const [Detail, detailApi] = useVbenModal({
  connectedComponent: DetailModal,
  destroyOnClose: true,
});

// ========== 我的作品 ==========

const myLoading = ref(false);
const myList = ref<AiVideoApi.Video[]>([]);
const myTotal = ref(0);
const myQuery = reactive({
  pageNo: 1,
  pageSize: 10,
  type: undefined as number | undefined,
});
const hasRunning = computed(() =>
  myList.value.some((item) => isAiVideoRunning(item.status)),
);
let myRequestId = 0; // 请求序号：只采用最后一次请求的结果，避免轮询的旧响应覆盖翻页、提交后的刷新

/** 查询我的作品；silent 为 true 时不显示加载状态（轮询使用） */
async function getMyList(silent = false) {
  const requestId = ++myRequestId;
  if (!silent) {
    myLoading.value = true;
  }
  try {
    const data = await getVideoMyPage(myQuery);
    if (requestId !== myRequestId) {
      return;
    }
    myList.value = data.list;
    myTotal.value = data.total;
  } finally {
    if (requestId === myRequestId) {
      myLoading.value = false;
    }
  }
}

/** 提交成功：回到我的作品第一页 */
function handleSubmitted() {
  myQuery.pageNo = 1;
  getMyList();
}

/** 按类型筛选：回到第 1 页 */
function handleSearch() {
  myQuery.pageNo = 1;
  getMyList();
}

/** 打开视频市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function openMarket() {
  router.push({ name: 'AiVideoMarket' });
}

// ========== 作品操作 ==========

/** 详情 */
function openDetail(item: AiVideoApi.Video) {
  detailApi.setData({ id: item.id }).open();
}

/** 做同款：带回左侧表单 */
async function handleSame(item: AiVideoApi.Video) {
  await createPanelRef.value?.applySame(item);
  ElMessage.success('已带入创作参数');
}

/**
 * 从视频市场「做同款」进入：取出交接的作品编号，查询详情后带入左侧表单（不带输入文件）
 *
 * 首次进入时 onMounted、onActivated 都会触发，交接编号取出即清空，只带入一次；
 * 地址上残留的 ?sameId= 只转为交接编号并清除，由清除后可见的工作台实例带入
 */
async function applyPendingSame() {
  const querySameId = Number(route.query.sameId);
  if (querySameId) {
    setPendingSameId(querySameId);
    const query = { ...route.query };
    delete query.sameId;
    await router.replace({ query });
    return;
  }
  const sameId = takePendingSameId();
  if (!sameId) {
    return;
  }
  await handleSame(await getVideoDetail(sameId));
}

/** 删除 */
async function handleDelete(item: AiVideoApi.Video) {
  try {
    await confirm('确认删除该作品？删除后不可恢复。');
  } catch {
    return;
  }
  await deleteVideoMy(item.id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess', [item.id]));
  await getMyList();
}

// ========== 轮询 ==========

let pollTimer: ReturnType<typeof setInterval> | undefined;
let polling = false; // 静默轮询是否进行中：上一次未返回时不再发起

function startPolling() {
  stopPolling();
  pollTimer = setInterval(async () => {
    if (!hasRunning.value || myLoading.value || polling) {
      return;
    }
    polling = true;
    try {
      await getMyList(true);
    } finally {
      polling = false;
    }
  }, POLL_INTERVAL);
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = undefined;
  }
}

/** 初始化：加载我的作品；?id= 深链打开详情；带入视频市场交接的做同款 */
onMounted(() => {
  getMyList();
  startPolling();
  const id = Number(route.query.id);
  if (id) {
    detailApi.setData({ id }).open();
  }
  applyPendingSame();
});
onActivated(() => {
  startPolling();
  applyPendingSame();
});
onDeactivated(stopPolling);
onBeforeUnmount(stopPolling);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 视频生成" url="https://doc.iocoder.cn/ai/video/" />
    </template>
    <!-- 高度占满可视区域：左侧表单、右侧作品各自滚动，生成按钮与分页始终可见 -->
    <div class="flex h-full gap-4 overflow-hidden">
      <!-- 左：创作面板 -->
      <div class="h-full w-[380px] flex-shrink-0">
        <CreatePanel ref="createPanelRef" @submitted="handleSubmitted" />
      </div>

      <!-- 右：我的作品（公开作品在独立的视频市场） -->
      <div class="flex h-full min-w-0 flex-1 flex-col rounded-lg bg-card p-4">
        <div class="mb-3 flex items-center justify-between">
          <span class="text-base font-medium">我的作品</span>
          <div class="flex items-center gap-2">
            <span
              v-if="hasRunning"
              class="text-xs text-[var(--el-text-color-secondary)]"
            >
              自动刷新中
            </span>
            <ElSelect
              v-model="myQuery.type"
              placeholder="全部类型"
              clearable
              class="!w-[130px]"
              @change="handleSearch"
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
            <ElButton @click="openMarket">
              <IconifyIcon icon="lucide:store" class="mr-1" />
              视频市场
            </ElButton>
          </div>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto pr-1">
          <VideoList
            :list="myList"
            :loading="myLoading"
            @detail="openDetail"
            @same="handleSame"
            @delete="handleDelete"
          />
        </div>
        <!-- 分页：固定在作品区右下角，不随列表滚动 -->
        <div class="flex flex-shrink-0 justify-end pt-3">
          <ElPagination
            v-model:current-page="myQuery.pageNo"
            v-model:page-size="myQuery.pageSize"
            :total="myTotal"
            :page-sizes="[10, 20, 30, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="getMyList()"
            @current-change="getMyList()"
          />
        </div>
      </div>
    </div>

    <!-- 详情 -->
    <Detail @same="handleSame" />
  </Page>
</template>

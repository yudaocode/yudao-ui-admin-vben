<script lang="ts" setup>
import type { AiImageApi } from '#/api/ai/creation/image';

import {
  computed,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  reactive,
  ref,
} from 'vue';
import { useRouter } from 'vue-router';

import { confirm, useVbenModal } from '@vben/common-ui';
import { AiImageStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Empty,
  message,
  Pagination,
  Spin,
} from 'ant-design-vue';

import {
  deleteImageMy,
  getImagePageMy,
  getImagePagePublic,
} from '#/api/ai/creation/image';
import { $t } from '#/locales';

import ImageCard from './card.vue';
import Detail from './detail.vue';
import Mask from './mask-modal.vue';

/** AI 绘图：作品区（工作台右侧的我的作品、图片市场共用；不搜索、不筛选） */
defineOptions({ name: 'AiImageWorks' });

const props = withDefaults(
  defineProps<{
    scope?: 'mine' | 'public'; // 作品来源：mine - 我的作品；public - 图片市场
  }>(),
  {
    scope: 'mine',
  },
);

const emit = defineEmits<{
  regenerate: [image: AiImageApi.Image];
}>();

const router = useRouter();

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: Detail,
  destroyOnClose: true,
});

const [MaskModal, maskModalApi] = useVbenModal({
  connectedComponent: Mask,
  destroyOnClose: true,
});

const POLL_INTERVAL = 3000; // 有生成中任务时的刷新间隔

const loading = ref(false); // 列表的加载中
const list = ref<AiImageApi.Image[]>([]); // 列表的数据
const total = ref(0); // 列表的总数
const queryParams = reactive({ pageNo: 1, pageSize: 10 });
/** 是否有生成中的任务：只在我的作品轮询 */
const hasRunning = computed(
  () =>
    props.scope === 'mine' &&
    list.value.some((item) => item.status === AiImageStatusEnum.IN_PROGRESS),
);
let requestId = 0; // 请求序号：只采用最后一次请求的结果，避免轮询、翻页的旧响应覆盖

/** 查询列表；silent 为 true 时不显示加载状态（轮询使用） */
async function getList(silent = false) {
  const currentRequestId = ++requestId;
  if (!silent) {
    loading.value = true;
  }
  try {
    const data =
      props.scope === 'mine'
        ? await getImagePageMy(queryParams)
        : await getImagePagePublic(queryParams);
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

/** 提交成功（创作、Midjourney 动作、局部重绘）：新记录在我的作品第 1 页，回到第 1 页 */
function refreshMine() {
  queryParams.pageNo = 1;
  getList();
}

/** 打开图片市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function openMarket() {
  router.push('/ai/image/market');
}

/** 详情 */
function handleDetail(image: AiImageApi.Image) {
  detailModalApi.setData({ id: image.id, scope: props.scope }).open();
}

/** 删除 */
async function handleDelete(image: AiImageApi.Image) {
  try {
    await confirm('确定删除该作品吗？派生作品与图片文件不随之删除。');
  } catch {
    return;
  }
  await deleteImageMy(image.id);
  message.success($t('ui.actionMessage.deleteSuccess', [`#${image.id}`]));
  await getList();
}

/** 局部重绘 */
function handleInpaint(image: AiImageApi.Image) {
  maskModalApi.setData(image).open();
}

// ========== 轮询 ==========

let pollTimer: ReturnType<typeof setInterval> | undefined; // 轮询定时器
let polling = false; // 静默轮询是否进行中：上一次未返回时不再发起

/** 开始轮询：有生成中的任务时，静默刷新当前页（不重置页码） */
function startPolling() {
  stopPolling();
  pollTimer = setInterval(async () => {
    if (!hasRunning.value || loading.value || polling) {
      return;
    }
    polling = true;
    try {
      await getList(true);
    } finally {
      polling = false;
    }
  }, POLL_INTERVAL);
}

/** 停止轮询 */
function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = undefined;
  }
}

defineExpose({ refreshMine });

/** 初始化 */
onMounted(() => {
  getList();
  startPolling();
});
onActivated(startPolling);
onDeactivated(stopPolling);
onBeforeUnmount(stopPolling);
</script>

<template>
  <Card
    :body-style="{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      paddingTop: '8px',
    }"
  >
    <div v-if="scope === 'mine'" class="mb-2 flex items-center justify-between">
      <span class="text-base font-medium">我的作品</span>
      <Button size="small" @click="openMarket">
        <template #icon>
          <IconifyIcon icon="lucide:store" class="mr-1 inline-block" />
        </template>
        图片市场
      </Button>
    </div>
    <div class="mb-3 flex items-center justify-between">
      <span class="text-xs text-gray-500">
        共 {{ total }} 条
        <template v-if="hasRunning"> · 有生成中任务时每 3 秒刷新</template>
      </span>
      <Button type="link" size="small" :loading="loading" @click="getList()">
        <template #icon>
          <IconifyIcon icon="lucide:refresh-cw" class="mr-1 inline-block" />
        </template>
        刷新
      </Button>
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto pr-1">
      <Spin :spinning="loading">
        <div class="min-h-[200px]">
          <Empty
            v-if="!loading && list.length === 0"
            :description="
              scope === 'mine'
                ? '暂无作品，在左侧开始创作吧～'
                : '暂无公开作品'
            "
            class="pt-10"
          />
          <div
            v-else
            class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3"
          >
            <ImageCard
              v-for="item in list"
              :key="item.id"
              :image="item"
              :scope="scope"
              @detail="handleDetail"
              @regenerate="(image) => emit('regenerate', image)"
              @delete="handleDelete"
              @inpaint="handleInpaint"
              @acted="refreshMine"
            />
          </div>
        </div>
      </Spin>
    </div>
    <!-- 分页：固定在作品区右下角，不随列表滚动 -->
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

    <!-- 详情、局部重绘 -->
    <DetailModal />
    <MaskModal @success="refreshMine" />
  </Card>
</template>

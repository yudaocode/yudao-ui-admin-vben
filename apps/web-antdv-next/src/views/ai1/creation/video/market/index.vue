<!-- 视频市场页：展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script lang="ts" setup>
import type { AiVideoRespVO } from '#/api/ai1/creation/video';

import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Form,
  FormItem,
  Input,
  Pagination,
  Select,
} from 'antdv-next';

import { getVideoMarketPage } from '#/api/ai1/creation/video';

import { VideoDetail, VideoList } from '../components';
import { setPendingSameId } from '../same';

defineOptions({ name: 'AiVideoMarket' });

const router = useRouter();

const [Detail, detailApi] = useVbenModal({
  connectedComponent: VideoDetail,
  destroyOnClose: true,
});

const loading = ref(false);
const list = ref<AiVideoRespVO[]>([]);
const total = ref(0);
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  type: undefined as number | undefined,
  prompt: undefined as string | undefined,
});
let requestId = 0; // 请求序号：只采用最后一次请求的结果

/** 刷新列表 */
async function handleRefresh() {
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
function handleQuery() {
  queryParams.pageNo = 1;
  handleRefresh();
}

/** 重置搜索 */
function handleReset() {
  queryParams.prompt = undefined;
  queryParams.type = undefined;
  handleQuery();
}

/** 查看视频详情 */
function handleDetail(item: AiVideoRespVO) {
  detailApi.setData({ id: item.id }).open();
}

/** 做同款：记下作品编号后回到视频创作页，由创作页带入左侧表单 */
function handleSame(item: AiVideoRespVO) {
  setPendingSameId(item.id);
  router.push('/ai1/creation/video');
}

/** 初始化 */
onMounted(() => {
  handleRefresh();
});
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col gap-2 overflow-hidden">
      <!-- 搜索工作栏 -->
      <Card class="flex-shrink-0" :styles="{ body: { padding: '12px 16px' } }">
        <Form layout="inline" :model="queryParams">
          <FormItem label="提示词">
            <Input
              v-model:value="queryParams.prompt"
              placeholder="请输入提示词"
              allow-clear
              class="!w-[240px]"
              @press-enter="handleQuery"
            />
          </FormItem>
          <FormItem label="类型">
            <Select
              v-model:value="queryParams.type"
              :options="getDictOptions(DICT_TYPE.AI_VIDEO_TYPE, 'number')"
              placeholder="请选择类型"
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
        <div class="min-h-0 flex-1 overflow-y-auto pr-1">
          <VideoList
            square
            :list="list"
            :loading="loading"
            @detail="handleDetail"
            @same="handleSame"
          />
        </div>
        <!-- 分页：固定在作品区右下角，不随列表滚动 -->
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
    </div>

    <!-- 详情 -->
    <Detail @same="handleSame" />
  </Page>
</template>

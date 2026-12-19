<!-- 工具市场页 -->
<script lang="ts" setup>
import type { AiToolRespVO } from '#/api/ai/tool';

import { onMounted, reactive, ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElCard,
  ElCol,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElPagination,
  ElRow,
} from 'element-plus';

import { getToolMarketPage } from '#/api/ai/tool';
import { DictTag } from '#/components/dict-tag';
import { MarketCard } from '#/views/ai/components';

import { ToolPreview } from '../components';

defineOptions({ name: 'AiToolMarket' });

const loading = ref(true);
const list = ref<AiToolRespVO[]>([]);
const total = ref(0);
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined as string | undefined,
});

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true;
  try {
    const data = await getToolMarketPage(queryParams);
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1;
  handleRefresh();
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.name = undefined;
  handleQuery();
}

const [PreviewModal, previewModalApi] = useVbenModal({
  connectedComponent: ToolPreview,
  destroyOnClose: true,
});

/** 查看工具详情 */
function handleDetail(item: AiToolRespVO) {
  previewModalApi.setData(item).open();
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="Agent 自定义工具"
        url="https://doc.iocoder.cn/ai/tool/"
      />
    </template>
    <div class="flex h-full flex-col gap-2 overflow-hidden">
      <!-- 搜索 -->
      <ElCard class="flex-shrink-0" :body-style="{ padding: '12px 16px' }">
        <ElForm inline :model="queryParams" class="-mb-[18px]" @submit.prevent>
          <ElFormItem label="工具名称">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入工具名称"
              clearable
              class="!w-[240px]"
              @keyup.enter="handleQuery"
            />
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

      <!-- 卡片列表 -->
      <ElCard
        class="min-h-0 flex-1"
        :body-style="{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }"
      >
        <div
          v-loading="loading"
          class="min-h-[200px] flex-1 overflow-y-auto overflow-x-hidden"
        >
          <ElRow v-if="list.length > 0" :gutter="16">
            <ElCol
              v-for="item in list"
              :key="item.id"
              :xs="24"
              :sm="12"
              :lg="8"
              :xl="6"
              class="mb-4"
            >
              <MarketCard
                :title="item.name"
                :description="item.description"
                icon="lucide:wrench"
              >
                <template #meta>
                  <DictTag
                    :type="DICT_TYPE.AI_SCRIPT_TYPE"
                    :value="item.type"
                  />
                  <span class="truncate">{{ item.code }}</span>
                  <span v-if="item.version">v{{ item.version }}</span>
                </template>
                <template #actions>
                  <ElButton link type="primary" @click="handleDetail(item)">
                    <IconifyIcon icon="lucide:eye" class="mr-1" />
                    查看详情
                  </ElButton>
                </template>
              </MarketCard>
            </ElCol>
          </ElRow>
          <ElEmpty v-else-if="!loading" description="暂无公开的工具" />
        </div>
        <!-- 分页：不随列表滚动 -->
        <div class="flex flex-shrink-0 justify-end pt-3">
          <ElPagination
            v-model:current-page="queryParams.pageNo"
            v-model:page-size="queryParams.pageSize"
            :total="total"
            :page-sizes="[12, 24, 48]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleRefresh"
            @current-change="handleRefresh"
          />
        </div>
      </ElCard>
    </div>

    <!-- 只读预览弹窗 -->
    <PreviewModal />
  </Page>
</template>

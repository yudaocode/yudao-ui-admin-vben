<!-- 知识库市场页：只展示摘要，在 Agent 表单中选择使用 -->
<script lang="ts" setup>
import type { AiKnowledgeRespVO } from '#/api/ai/knowledge';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { useUserStore } from '@vben/stores';
import { formatDate } from '@vben/utils';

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

import { getKnowledgeMarketPage } from '#/api/ai/knowledge';
import { MarketCard } from '#/views/ai/components';

import { KnowledgeForm } from '../components';

defineOptions({ name: 'AiKnowledgeMarket' });

const router = useRouter(); // 路由：自己的库跳回个人列表

const userStore = useUserStore();
const currentUserId = computed(() => userStore.userInfo?.id);

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: KnowledgeForm,
  destroyOnClose: true,
}); // 查看：只读展示知识库配置（复用知识库表单），不含文档、分段

const loading = ref(true);
const list = ref<AiKnowledgeRespVO[]>([]);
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
    const data = await getKnowledgeMarketPage(queryParams);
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

/** 查看知识库详情 */
function handleDetail(item: AiKnowledgeRespVO) {
  formModalApi.setData({ type: 'detail', id: item.id }).open();
}

/** 去个人管理 */
function handleManage() {
  router.push({ name: 'AiKnowledgeConfig' });
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 知识库" url="https://doc.iocoder.cn/ai/knowledge/" />
    </template>
    <FormModal />
    <div class="flex h-full flex-col gap-2">
      <!-- 搜索 -->
      <ElCard :body-style="{ paddingBottom: '0' }">
        <ElForm inline @submit.prevent>
          <ElFormItem label="知识库名称">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入知识库名称"
              clearable
              class="!w-60"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem>
            <ElButton type="primary" @click="handleQuery">
              <IconifyIcon icon="lucide:search" class="mr-1" />
              搜索
            </ElButton>
            <ElButton @click="handleReset">
              <IconifyIcon icon="lucide:rotate-ccw" class="mr-1" />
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
        <div v-loading="loading" class="min-h-[200px] flex-1 overflow-y-auto">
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
                :avatar="item.avatar"
                icon="lucide:library"
              >
                <template #meta>
                  <span class="truncate">{{ item.ownerName }}</span>
                  <span>文档 {{ item.documentCount ?? 0 }}</span>
                  <span>分段 {{ item.chunkCount ?? 0 }}</span>
                  <span>引用 Agent {{ item.agentCount ?? 0 }}</span>
                </template>
                <template #actions>
                  <span class="mr-auto text-xs text-gray-500">
                    更新于 {{ formatDate(item.updateTime, 'YYYY-MM-DD') }}
                  </span>
                  <ElButton type="primary" link @click="handleDetail(item)">
                    <IconifyIcon icon="lucide:eye" class="mr-1" />
                    查看
                  </ElButton>
                  <ElButton
                    v-if="item.userId === currentUserId"
                    type="primary"
                    link
                    @click="handleManage"
                  >
                    去个人管理
                  </ElButton>
                </template>
              </MarketCard>
            </ElCol>
          </ElRow>
          <ElEmpty v-else-if="!loading" />
        </div>
        <!-- 分页 -->
        <div class="flex justify-end pt-3">
          <ElPagination
            v-model:current-page="queryParams.pageNo"
            v-model:page-size="queryParams.pageSize"
            :total="total"
            :page-sizes="[12, 24, 48]"
            layout="total, sizes, prev, pager, next, jumper"
            background
            @current-change="handleRefresh"
            @size-change="handleQuery"
          />
        </div>
      </ElCard>
    </div>
  </Page>
</template>

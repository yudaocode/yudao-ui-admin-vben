<!-- Agent 市场页：浏览公开的 Agent，开始对话 -->
<script lang="ts" setup>
import type { AiAgentRespVO } from '#/api/ai/agent';

import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElCard,
  ElCol,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElPagination,
  ElRow,
  ElSelect,
} from 'element-plus';

import { getAgentMarketPage } from '#/api/ai/agent';
import { DictTag } from '#/components/dict-tag';
import { MarketCard } from '#/views/ai/components';

defineOptions({ name: 'AiAgentMarket' });

const router = useRouter();

const loading = ref(true);
const list = ref<AiAgentRespVO[]>([]);
const total = ref(0);
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined as string | undefined,
  category: undefined as number | undefined,
});

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true;
  try {
    const data = await getAgentMarketPage(queryParams);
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
  queryParams.category = undefined;
  handleQuery();
}

/** 开始对话 */
function handleChat(row: AiAgentRespVO) {
  router.push({ name: 'AiSession', query: { agentId: String(row.id) } });
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Agent 配置" url="https://doc.iocoder.cn/ai/agent/" />
    </template>
    <div class="flex h-full flex-col gap-2">
      <!-- 搜索 -->
      <ElCard :body-style="{ paddingBottom: '0' }">
        <ElForm inline @submit.prevent>
          <ElFormItem label="Agent 名称">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入 Agent 名称"
              clearable
              class="!w-60"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="分类">
            <ElSelect
              v-model="queryParams.category"
              placeholder="请选择分类"
              clearable
              class="!w-60"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.AI_AGENT_CATEGORY)"
                :key="String(dict.value)"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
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

      <!-- 列表 -->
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
                icon="lucide:cpu"
              >
                <template #meta>
                  <DictTag
                    :type="DICT_TYPE.AI_AGENT_CATEGORY"
                    :value="item.category ?? 0"
                  />
                </template>
                <template #actions>
                  <ElButton type="primary" link @click="handleChat(item)">
                    <IconifyIcon icon="lucide:message-circle" class="mr-1" />
                    开始对话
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

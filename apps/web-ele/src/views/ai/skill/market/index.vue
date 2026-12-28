<!-- 技能市场页 -->
<script lang="ts" setup>
import type { AiSkillRespVO } from '#/api/ai/skill';

import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';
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
  ElTag,
} from 'element-plus';

import { getSkillMarketPage } from '#/api/ai/skill';
import { MarketCard } from '#/views/ai/components';

defineOptions({ name: 'AiSkillMarket' });

const router = useRouter();

const loading = ref(true);
const list = ref<AiSkillRespVO[]>([]);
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
    const data = await getSkillMarketPage(queryParams);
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

/** 只读查看技能文件 */
function handleView(item: AiSkillRespVO) {
  router.push({
    name: 'AiSkillFile',
    params: { skillId: item.id },
    query: { from: 'market', readonly: 'true' },
  });
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Skills 技能" url="https://doc.iocoder.cn/ai/skill/" />
    </template>
    <div class="flex h-full flex-col gap-2 overflow-hidden">
      <!-- 搜索 -->
      <ElCard class="flex-shrink-0" :body-style="{ padding: '12px 16px' }">
        <ElForm inline :model="queryParams" class="-mb-[18px]">
          <ElFormItem label="技能名称">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入技能名称"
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
                icon="lucide:wand-sparkles"
              >
                <template #meta>
                  <ElTag size="small">v{{ item.version }}</ElTag>
                  <span class="flex items-center gap-0.5">
                    <IconifyIcon icon="lucide:file-text" class="size-3" />
                    {{ item.fileCount ?? 0 }} 个文件
                  </span>
                </template>
                <template #actions>
                  <ElButton link type="primary" @click="handleView(item)">
                    <IconifyIcon icon="lucide:eye" class="mr-1" />
                    查看
                  </ElButton>
                </template>
              </MarketCard>
            </ElCol>
          </ElRow>
          <ElEmpty v-else-if="!loading" description="暂无数据" />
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
  </Page>
</template>

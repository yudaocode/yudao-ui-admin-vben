<script lang="ts" setup>
import type { AiMcpApi } from '#/api/ai1/mcp';

import { onMounted, reactive, ref } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';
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

import { getMcpMarketPage } from '#/api/ai1/mcp';
import { MarketCard } from '#/views/ai1/components';

import ToolTable from '../components/tool-table.vue';
import { getMcpTransportLabel } from '../data';

/** AI MCP 市场 */
defineOptions({ name: 'AiMcpMarket' });

const loading = ref(true); // 列表的加载中
const list = ref<AiMcpApi.Mcp[]>([]); // 列表的数据
const total = ref(0); // 列表的总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined as string | undefined,
});

/** 查询列表 */
async function getList() {
  loading.value = true;
  try {
    const data = await getMcpMarketPage(queryParams);
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1;
  getList();
}

/** 重置按钮操作 */
function resetQuery() {
  queryParams.name = undefined;
  handleQuery();
}

/** 查看 Tool */
const detail = ref<AiMcpApi.Mcp>(); // 查看的 MCP
const [DetailModal, detailModalApi] = useVbenModal({
  showConfirmButton: false,
  cancelText: '关闭',
});
function openDetail(item: AiMcpApi.Mcp) {
  detail.value = item;
  detailModalApi.open();
}

/** 初始化 */
onMounted(() => {
  getList();
});
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col gap-2 overflow-hidden">
      <!-- 搜索工作栏 -->
      <ElCard class="flex-shrink-0" :body-style="{ padding: '12px 16px' }">
        <ElForm inline :model="queryParams" class="-mb-[18px]">
          <ElFormItem label="MCP 名称">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入MCP 名称"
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
            <ElButton @click="resetQuery">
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
              <!-- Tool 只展示数量，完整列表经「查看 Tool」弹窗 -->
              <MarketCard
                :title="item.name"
                :description="item.description"
                icon="lucide:plug-zap"
              >
                <template #meta>
                  <ElTag size="small">
                    {{ getMcpTransportLabel(item.transport) }}
                  </ElTag>
                  <span class="flex items-center gap-0.5">
                    <IconifyIcon icon="lucide:wrench" class="size-3" />
                    {{ item.snapshotTools?.length ?? 0 }} 个 Tool
                  </span>
                </template>
                <template #actions>
                  <ElButton link type="primary" @click="openDetail(item)">
                    <IconifyIcon icon="lucide:eye" class="mr-1" />
                    查看 Tool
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
            @size-change="getList"
            @current-change="getList"
          />
        </div>
      </ElCard>
    </div>

    <!-- Tool 详情弹窗 -->
    <DetailModal :title="detail?.name || 'MCP Tool'" class="w-[720px]">
      <ToolTable :tools="detail?.snapshotTools" :max-height="420" />
    </DetailModal>
  </Page>
</template>

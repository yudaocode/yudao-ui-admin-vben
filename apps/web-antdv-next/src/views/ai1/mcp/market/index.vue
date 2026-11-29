<script lang="ts" setup>
import type { AiMcpApi } from '#/api/ai1/mcp';

import { onMounted, reactive, ref } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Col,
  Empty,
  Input,
  Pagination,
  Row,
  Tag,
} from 'antdv-next';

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
    <div class="flex h-full flex-col gap-2">
      <!-- 搜索工作栏 -->
      <Card :styles="{ body: { padding: '16px' } }">
        <div class="flex flex-wrap items-center gap-3">
          <Input
            v-model:value="queryParams.name"
            allow-clear
            class="!w-[240px]"
            placeholder="请输入MCP 名称"
            @press-enter="handleQuery"
          >
            <template #prefix>
              <span class="text-muted-foreground">MCP 名称</span>
            </template>
          </Input>
          <Button type="primary" @click="handleQuery">
            <IconifyIcon icon="lucide:search" class="mr-1" /> 搜索
          </Button>
          <Button @click="resetQuery">
            <IconifyIcon icon="lucide:rotate-ccw" class="mr-1" /> 重置
          </Button>
        </div>
      </Card>

      <!-- 卡片列表 -->
      <Card
        class="min-h-0 flex-1"
        :styles="{
          body: {
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            padding: '16px',
          },
        }"
      >
        <div
          v-loading="loading"
          class="relative min-h-[200px] flex-1 overflow-y-auto overflow-x-hidden"
        >
          <Row v-if="list.length > 0" :gutter="[16, 16]">
            <Col
              v-for="item in list"
              :key="item.id"
              :xs="24"
              :sm="12"
              :lg="8"
              :xl="6"
            >
              <!-- Tool 只展示数量，完整列表经「查看 Tool」弹窗 -->
              <MarketCard
                :title="item.name"
                :description="item.description"
                icon="lucide:plug-zap"
              >
                <template #meta>
                  <Tag class="!mr-0">
                    {{ getMcpTransportLabel(item.transport) }}
                  </Tag>
                  <span class="flex items-center gap-0.5">
                    <IconifyIcon icon="lucide:wrench" class="size-3" />
                    {{ item.snapshotTools?.length ?? 0 }} 个 Tool
                  </span>
                </template>
                <template #actions>
                  <Button type="link" size="small" @click="openDetail(item)">
                    <IconifyIcon icon="lucide:eye" class="mr-1" /> 查看 Tool
                  </Button>
                </template>
              </MarketCard>
            </Col>
          </Row>
          <Empty v-else-if="!loading" class="mt-10" />
        </div>
        <div class="flex justify-end pt-3">
          <Pagination
            v-model:current="queryParams.pageNo"
            v-model:page-size="queryParams.pageSize"
            :total="total"
            :page-size-options="['12', '24', '48']"
            :show-total="(value: number) => `共 ${value} 条`"
            show-size-changer
            @change="() => getList()"
          />
        </div>
      </Card>
    </div>

    <!-- Tool 详情弹窗 -->
    <DetailModal :title="detail?.name || 'MCP Tool'" class="w-[720px]">
      <ToolTable :tools="detail?.snapshotTools" :max-height="420" />
    </DetailModal>
  </Page>
</template>

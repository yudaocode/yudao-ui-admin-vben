<!-- MCP 市场页 -->
<script lang="ts" setup>
import type { AiMcpRespVO } from '#/api/ai/mcp';

import { onMounted, reactive, ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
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

import { getMcpMarketPage } from '#/api/ai/mcp';
import { MarketCard } from '#/views/ai/components';

import { ToolTable } from '../components';
import { getMcpTransportLabel } from '../data';

defineOptions({ name: 'AiMcpMarket' });

const loading = ref(true);
const list = ref<AiMcpRespVO[]>([]);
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
    const data = await getMcpMarketPage(queryParams);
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

const detail = ref<AiMcpRespVO>(); // 查看的 MCP
const [DetailModal, detailModalApi] = useVbenModal({
  showConfirmButton: false,
  cancelText: '关闭',
});

/** 查看 MCP 详情 */
function handleDetail(item: AiMcpRespVO) {
  detail.value = item;
  detailModalApi.open();
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="MCP 工具" url="https://doc.iocoder.cn/ai/mcp-client/" />
    </template>
    <div class="flex h-full flex-col gap-2">
      <!-- 搜索 -->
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
          <Button @click="handleReset">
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
                    {{ item.toolSchemas?.length ?? 0 }} 个 Tool
                  </span>
                </template>
                <template #actions>
                  <Button type="link" size="small" @click="handleDetail(item)">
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
            @change="() => handleRefresh()"
          />
        </div>
      </Card>
    </div>

    <!-- Tool 详情弹窗 -->
    <DetailModal :title="detail?.name || 'MCP Tool'" class="w-[720px]">
      <ToolTable :tools="detail?.toolSchemas" :max-height="420" />
    </DetailModal>
  </Page>
</template>

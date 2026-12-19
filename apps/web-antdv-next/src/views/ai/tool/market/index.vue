<!-- 工具市场页 -->
<script lang="ts" setup>
import type { AiToolRespVO } from '#/api/ai/tool';

import { onMounted, reactive, ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { Button, Card, Col, Empty, Input, Pagination, Row } from 'antdv-next';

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
    <div class="flex h-full flex-col gap-2">
      <!-- 搜索 -->
      <Card :styles="{ body: { padding: '16px' } }">
        <div class="flex flex-wrap items-center gap-3">
          <Input
            v-model:value="queryParams.name"
            allow-clear
            class="!w-[240px]"
            placeholder="请输入工具名称"
            @press-enter="handleQuery"
          >
            <template #prefix>
              <span class="text-muted-foreground">工具名称</span>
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
                  <Button type="link" size="small" @click="handleDetail(item)">
                    <IconifyIcon icon="lucide:eye" class="mr-1" /> 查看详情
                  </Button>
                </template>
              </MarketCard>
            </Col>
          </Row>
          <Empty
            v-else-if="!loading"
            class="mt-10"
            description="暂无公开的工具"
          />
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

    <!-- 只读预览弹窗 -->
    <PreviewModal />
  </Page>
</template>

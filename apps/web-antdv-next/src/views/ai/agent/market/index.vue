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
  Button,
  Card,
  Col,
  Empty,
  Form,
  FormItem,
  Input,
  Pagination,
  Row,
  Select,
  Spin,
} from 'antdv-next';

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
      <Card :styles="{ body: { paddingBottom: '0' } }">
        <Form layout="inline">
          <FormItem label="Agent 名称" class="mb-4">
            <Input
              v-model:value="queryParams.name"
              placeholder="请输入 Agent 名称"
              allow-clear
              class="!w-60"
              @press-enter="handleQuery"
            />
          </FormItem>
          <FormItem label="分类" class="mb-4">
            <Select
              v-model:value="queryParams.category"
              :options="getIntDictOptions(DICT_TYPE.AI_AGENT_CATEGORY)"
              placeholder="请选择分类"
              allow-clear
              class="!w-60"
            />
          </FormItem>
          <FormItem class="mb-4">
            <Button type="primary" class="mr-2" @click="handleQuery">
              <template #icon>
                <IconifyIcon icon="lucide:search" />
              </template>
              搜索
            </Button>
            <Button @click="handleReset">
              <template #icon>
                <IconifyIcon icon="lucide:rotate-ccw" />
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
        <Spin
          :spinning="loading"
          wrapper-class-name="min-h-0 flex-1 overflow-y-auto"
        >
          <Row v-if="list.length > 0" :gutter="16">
            <Col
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
                  <Button type="link" size="small" @click="handleChat(item)">
                    <template #icon>
                      <IconifyIcon icon="lucide:message-circle" />
                    </template>
                    开始对话
                  </Button>
                </template>
              </MarketCard>
            </Col>
          </Row>
          <Empty v-else-if="!loading" class="py-10" />
        </Spin>
        <!-- 分页 -->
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
  </Page>
</template>

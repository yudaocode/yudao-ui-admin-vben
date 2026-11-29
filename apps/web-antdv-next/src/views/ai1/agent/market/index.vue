<script lang="ts" setup>
import type { AiAgentApi } from '#/api/ai1/agent';

import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';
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

import { getAgentMarketPage } from '#/api/ai1/agent';
import { DictTag } from '#/components/dict-tag';
import { MarketCard } from '#/views/ai1/components';

/** Agent 市场：浏览公开的 Agent，开始对话 */
defineOptions({ name: 'AiAgentMarket' });

const router = useRouter();

const loading = ref(true); // 列表的加载中
const list = ref<AiAgentApi.Agent[]>([]); // 列表的数据
const total = ref(0); // 列表的总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined as string | undefined,
  category: undefined as number | undefined,
});

/** 查询列表 */
async function getList() {
  loading.value = true;
  try {
    const data = await getAgentMarketPage(queryParams);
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
  queryParams.category = undefined;
  handleQuery();
}

/** 开始对话 */
function handleChat(row: AiAgentApi.Agent) {
  router.push({ name: 'AiSession', query: { agentId: String(row.id) } });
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
              :options="getDictOptions(DICT_TYPE.AI_AGENT_CATEGORY, 'number')"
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
            <Button @click="resetQuery">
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
            @change="() => getList()"
          />
        </div>
      </Card>
    </div>
  </Page>
</template>

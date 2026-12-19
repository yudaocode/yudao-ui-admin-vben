<!-- 工作流广场：浏览同租户公开的工作流，可以运行、查看运行记录、复制 -->
<script lang="ts" setup>
import type {
  WorkflowRunDrawerData,
  WorkflowRunRecordData,
} from '../run/types';

import type { AiWorkflowRespVO } from '#/api/ai/workflow';

import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { DocAlert, Page, useVbenDrawer, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { formatDate } from '@vben/utils';

import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  FormItem,
  Input,
  message,
  Pagination,
  Row,
  Spin,
  Tag,
} from 'antdv-next';

import {
  getWorkflowMarketPage,
  getWorkflowVersionGraph,
} from '#/api/ai/workflow';
import { MarketCard } from '#/views/ai/components';
import { parseWorkflowGraph } from '#/views/ai/workflow/utils';

import WorkflowRunDrawer from '../run/workflow-run-drawer.vue';
import WorkflowRunRecordList from '../run/workflow-run-record-list.vue';

defineOptions({ name: 'AiWorkflowMarket' });

const router = useRouter();
const { hasAccessByCodes } = useAccess();

const loading = ref(true); // 列表的加载中
const list = ref<AiWorkflowRespVO[]>([]); // 列表的数据
const total = ref(0); // 列表的总条数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined as string | undefined,
});

const [RunDrawer, runDrawerApi] = useVbenDrawer({
  connectedComponent: WorkflowRunDrawer,
});
const [RecordModal, recordModalApi] = useVbenModal({
  connectedComponent: WorkflowRunRecordList,
  destroyOnClose: true,
});

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true;
  try {
    const data = await getWorkflowMarketPage(queryParams);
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

/** 是否可以正式运行：启用并且已发布 */
function isRunnable(row: AiWorkflowRespVO) {
  return row.status === CommonStatusEnum.ENABLE && !!row.version;
}

/** 正式运行：读取线上版本的图，按开始节点参数填写后运行 */
async function handleRun(row: AiWorkflowRespVO) {
  const graph = await getWorkflowVersionGraph(row.id);
  if (!graph) {
    message.warning('工作流还没有发布，请先发布版本');
    return;
  }
  runDrawerApi
    .setData({
      mode: 'run',
      graph: parseWorkflowGraph(graph),
      workflowId: row.id,
      workflowName: row.name,
    } satisfies WorkflowRunDrawerData)
    .open();
}

/** 运行记录：查看工作流的历史运行 */
function handleRecords(row: AiWorkflowRespVO) {
  recordModalApi
    .setData({
      workflowId: row.id,
      workflowName: row.name,
    } satisfies WorkflowRunRecordData)
    .open();
}

/** 复制：进入新增页，带入来源的名称、备注和画布，保存后才创建 */
function handleCopy(row: AiWorkflowRespVO) {
  router.push({ name: 'AiWorkflowCreate', query: { copyId: String(row.id) } });
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 工作流" url="https://doc.iocoder.cn/ai/workflow/" />
    </template>
    <div class="flex h-full flex-col gap-2">
      <!-- 搜索 -->
      <Card :styles="{ body: { paddingBottom: '0' } }">
        <Form layout="inline">
          <FormItem label="名称" class="mb-4">
            <Input
              v-model:value="queryParams.name"
              placeholder="请输入工作流名称"
              allow-clear
              class="!w-60"
              @press-enter="handleQuery"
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
                :description="item.remark"
                icon="ep:share"
              >
                <template #meta>
                  <Tag v-if="item.version" color="success" class="shrink-0">
                    已发布 v{{ item.version }}
                  </Tag>
                  <Tag v-else class="shrink-0">未发布</Tag>
                  <Tag
                    v-if="item.status !== CommonStatusEnum.ENABLE"
                    color="error"
                    class="shrink-0"
                  >
                    已停用
                  </Tag>
                  <span class="shrink-0">
                    节点 {{ item.nodeCount ?? 0 }} · 连线
                    {{ item.edgeCount ?? 0 }}
                  </span>
                  <span class="min-w-0 truncate" :title="item.code">
                    {{ item.code }}
                  </span>
                </template>
                <template #actions>
                  <!-- 所属用户 + 更新时间 -->
                  <div class="mr-auto min-w-0 text-xs leading-[18px]">
                    <div
                      class="text-muted-foreground truncate"
                      :title="item.userNickname"
                    >
                      {{ item.userNickname }}
                    </div>
                    <div class="text-muted-foreground opacity-70">
                      {{ formatDate(item.updateTime, 'YYYY-MM-DD HH:mm') }}
                    </div>
                  </div>
                  <Button
                    v-if="hasAccessByCodes(['ai1:workflow:test'])"
                    type="link"
                    size="small"
                    :disabled="!isRunnable(item)"
                    @click="handleRun(item)"
                  >
                    运行
                  </Button>
                  <Button type="link" size="small" @click="handleRecords(item)">
                    运行记录
                  </Button>
                  <Button
                    v-if="hasAccessByCodes(['ai1:workflow:create'])"
                    type="link"
                    size="small"
                    @click="handleCopy(item)"
                  >
                    复制
                  </Button>
                </template>
              </MarketCard>
            </Col>
          </Row>
          <Empty
            v-else-if="!loading"
            class="py-10"
            description="广场里还没有公开的工作流"
          />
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
    <!-- 运行抽屉：正式运行线上版本 -->
    <RunDrawer />
    <!-- 运行记录：查看工作流的历史运行 -->
    <RecordModal />
  </Page>
</template>

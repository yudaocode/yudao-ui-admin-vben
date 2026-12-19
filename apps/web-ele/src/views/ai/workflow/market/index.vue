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
  ElButton,
  ElCard,
  ElCol,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElPagination,
  ElRow,
  ElTag,
} from 'element-plus';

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
    ElMessage.warning('工作流还没有发布，请先发布版本');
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
      <ElCard :body-style="{ paddingBottom: '0' }">
        <ElForm inline @submit.prevent>
          <ElFormItem label="名称">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入工作流名称"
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
                :description="item.remark"
                icon="ep:share"
              >
                <template #meta>
                  <ElTag v-if="item.version" type="success" class="shrink-0">
                    已发布 v{{ item.version }}
                  </ElTag>
                  <ElTag type="info" v-else class="shrink-0">未发布</ElTag>
                  <ElTag
                    v-if="item.status !== CommonStatusEnum.ENABLE"
                    type="danger"
                    class="shrink-0"
                  >
                    已停用
                  </ElTag>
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
                  <ElButton
                    v-if="hasAccessByCodes(['ai1:workflow:test'])"
                    type="primary"
                    link
                    size="small"
                    :disabled="!isRunnable(item)"
                    @click="handleRun(item)"
                  >
                    运行
                  </ElButton>
                  <ElButton
                    type="primary"
                    link
                    size="small"
                    @click="handleRecords(item)"
                  >
                    运行记录
                  </ElButton>
                  <ElButton
                    v-if="hasAccessByCodes(['ai1:workflow:create'])"
                    type="primary"
                    link
                    size="small"
                    @click="handleCopy(item)"
                  >
                    复制
                  </ElButton>
                </template>
              </MarketCard>
            </ElCol>
          </ElRow>
          <ElEmpty
            v-else-if="!loading"
            class="py-10"
            description="广场里还没有公开的工作流"
          />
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
    <!-- 运行抽屉：正式运行线上版本 -->
    <RunDrawer />
    <!-- 运行记录：查看工作流的历史运行 -->
    <RecordModal />
  </Page>
</template>

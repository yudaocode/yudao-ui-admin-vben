<script lang="ts" setup>
import type { AiWorkflowRunApi } from '#/api/ai1/workflow/run';

import { computed, onBeforeUnmount, ref, watch } from 'vue';

import { useAccess } from '@vben/access';
import { confirm } from '@vben/common-ui';
import {
  AiWorkflowNodeRunStatusEnum,
  AiWorkflowNodeTypeEnum,
  DICT_TYPE,
  isAiWorkflowRunning,
  isAiWorkflowWaiting,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { formatDateTime } from '@vben/utils';

import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElEmpty,
  ElImage,
  ElMessage,
  ElTable,
  ElTableColumn,
  ElTag,
} from 'element-plus';

import {
  getWorkflowRun,
  getWorkflowRunGraph,
  getWorkflowRunNode,
  stopWorkflowRun,
} from '#/api/ai1/workflow/run';
import { DictTag } from '#/components/dict-tag';
import {
  formatWorkflowDuration,
  formatWorkflowJson,
} from '#/views/ai1/utils/format';

import { parseWorkflowRunGraph } from '../graph/graph';
import { getWorkflowNodeLabel } from '../node/constants';
import WorkflowRunConfirmCard from './workflow-run-confirm-card.vue';
import WorkflowRunGraphViewer from './workflow-run-graph-viewer.vue';

/** AI 工作流：运行详情。展示运行状态、输入输出与节点执行；运行中每秒轮询、等待确认时每 5 秒轮询，终态停止 */
defineOptions({ name: 'AiWorkflowRunDetail' });

const props = withDefaults(
  defineProps<{
    column?: number; // 描述列数：抽屉中用 1，弹窗中用 2
    runId?: number | string; // 运行编号，原样传递不转 Number
    showGraph?: boolean; // 是否展示运行图回放
    stoppable?: boolean; // 是否展示停止按钮
  }>(),
  { column: 2, runId: undefined, showGraph: false, stoppable: true },
);

const emit = defineEmits<{
  change: [
    run: AiWorkflowRunApi.Run | undefined,
    statusMap: Record<string, number>,
  ]; // 每次轮询结果，用于画布节点着色；切换运行时为空
  finished: [run: AiWorkflowRunApi.Run]; // 运行进入终态（成功、失败或已取消）
}>();

/** 节点执行表格的行：运行摘要字段为空表示节点没有运行记录；循环体内的节点每轮一行 */
interface NodeRow extends Partial<AiWorkflowRunApi.NodeSummary> {
  rowKey: string; // 行编号：节点编号#轮次
  nodeKey: string; // 图中的节点编号
  nodeType: string; // 节点类型；图中找不到该节点时为空串
  label: string; // 节点名称；图中找不到该节点时显示节点编号
}

const POLL_INTERVAL = 1000; // 运行中的轮询间隔（毫秒）
const WAITING_POLL_INTERVAL = 5000; // 等待确认的轮询间隔（毫秒）：发现其它人已确认、已停止或已超时
const RETRY_POLL_INTERVAL = 5000; // 加载失败（例如网络中断）后的重试间隔（毫秒）
const MAX_RETRY_COUNT = 3; // 连续失败的最大重试次数：超过后停止自动刷新，重新打开即可再加载
/** 输入输出 JSON 的展示样式 */
const JSON_CLASS =
  'bg-muted m-0 max-h-60 overflow-auto whitespace-pre-wrap break-all rounded px-2.5 py-2 font-mono text-xs leading-normal';
/** 输出音频的节点类型：语音合成、生成音乐 */
const AUDIO_NODE_TYPES: string[] = [
  AiWorkflowNodeTypeEnum.SPEECH,
  AiWorkflowNodeTypeEnum.MUSIC,
];

const { hasAccessByCodes } = useAccess();

const loading = ref(false); // 运行加载中；轮询期间保留已有内容
const stopping = ref(false); // 停止请求中
const run = ref<AiWorkflowRunApi.Run>(); // 当前运行，含节点摘要
const graph = ref<{ edges: any[]; nodes: any[] }>({ edges: [], nodes: [] }); // 本次运行使用的图
const nodeDetails = ref<Record<string, AiWorkflowRunApi.Node>>({}); // rowKey → 节点输入输出快照，展开时按需加载
const nodeLoadingKeys = ref<string[]>([]); // 正在加载快照的行
const expandedKeys = ref<string[]>([]); // 已展开的行（rowKey）；轮询时据此刷新快照
const selectedKey = ref<string>(); // 表格与回放图中高亮的节点
let pollTimer: ReturnType<typeof setTimeout> | undefined; // 轮询定时器；运行结束、切换运行或卸载时清除
let unmounted = false; // 已卸载：不再发起请求
let currentRefresh = {}; // 最近一次加载：只接收它的结果，较早发出、较晚返回的结果丢弃
let failCount = 0; // 连续加载失败的次数；成功、切换运行时清零

const running = computed(() => isAiWorkflowRunning(run.value?.status)); // 运行中：继续轮询
const waiting = computed(() => isAiWorkflowWaiting(run.value?.status)); // 等待确认：展示确认卡片，慢速轮询
const active = computed(() => running.value || waiting.value); // 未结束：未执行节点显示未开始

/** 行编号：节点编号#轮次，循环外的轮次为 -1 */
function toRowKey(nodeKey: string, iterationIndex?: number) {
  return `${nodeKey}#${iterationIndex ?? -1}`;
}

/** 生图节点输出中的图片地址 */
function getImageUrl(outputs?: null | Record<string, any>) {
  return typeof outputs?.url === 'string' && outputs.url
    ? outputs.url
    : undefined;
}

/** 语音合成、生成音乐、生成视频节点输出中的文件地址：只播放 http(s) 地址 */
function getMediaUrl(outputs?: null | Record<string, any>) {
  return typeof outputs?.url === 'string' && /^https?:\/\//i.test(outputs.url)
    ? outputs.url
    : undefined;
}

/** nodeKey → 节点运行状态；循环体内的节点取最近一轮 */
const statusMap = computed(() => {
  const result: Record<string, number> = {};
  run.value?.nodes?.forEach((node) => {
    result[node.nodeKey] = node.status;
  });
  return result;
});

/** 表格行：已执行的节点按开始时间在前，未执行的节点按图中顺序在后 */
const nodeRows = computed<NodeRow[]>(() => {
  const graphNodes = new Map(graph.value.nodes.map((node) => [node.id, node]));
  const toRow = (
    nodeKey: string,
    summary?: AiWorkflowRunApi.NodeSummary,
  ): NodeRow => {
    const node = graphNodes.get(nodeKey);
    return {
      ...summary,
      rowKey: toRowKey(nodeKey, summary?.iterationIndex),
      nodeKey,
      nodeType: node?.type ?? '',
      label: node ? getWorkflowNodeLabel(node) : nodeKey,
    };
  };
  const executed = (run.value?.nodes || []).map((summary) =>
    toRow(summary.nodeKey, summary),
  );
  const executedKeys = new Set(executed.map((row) => row.nodeKey));
  const pending = graph.value.nodes
    .filter((node) => !executedKeys.has(node.id))
    .map((node) => toRow(node.id));
  return [...executed, ...pending];
});

/** 等待确认的行：同一时间只有一个 */
const waitingRow = computed(() =>
  nodeRows.value.find(
    (row) => row.status === AiWorkflowNodeRunStatusEnum.WAITING,
  ),
);

/** 停止轮询 */
function clearPoll() {
  if (pollTimer) {
    clearTimeout(pollTimer);
    pollTimer = undefined;
  }
}

/** 加载本次运行使用的图：节点名称、类型从图中对照 */
async function loadGraph(runId: number | string) {
  const data = await getWorkflowRunGraph(runId);
  if (!unmounted && runId === props.runId) {
    graph.value = parseWorkflowRunGraph(data);
  }
}

/** 加载节点输入输出快照；循环体内的节点按轮次 */
async function loadNodeDetail(nodeKey: string, iterationIndex?: number) {
  const runId = props.runId;
  if (!runId) {
    return;
  }
  const rowKey = toRowKey(nodeKey, iterationIndex);
  nodeLoadingKeys.value = [...nodeLoadingKeys.value, rowKey];
  try {
    const data = await getWorkflowRunNode(runId, nodeKey, iterationIndex);
    if (!unmounted && runId === props.runId) {
      nodeDetails.value[rowKey] = data;
    }
  } finally {
    nodeLoadingKeys.value = nodeLoadingKeys.value.filter(
      (item) => item !== rowKey,
    );
  }
}

/** 加载运行；运行中继续轮询，加载失败时（例如网络中断）未结束的运行稍后重试 */
async function refresh() {
  clearPoll();
  const current = (currentRefresh = {});
  const runId = props.runId;
  if (!runId) {
    run.value = undefined;
    return;
  }
  if (unmounted) {
    return;
  }
  loading.value = true;
  try {
    const previousStatus = new Map(
      (run.value?.nodes || []).map((n) => [
        toRowKey(n.nodeKey, n.iterationIndex),
        n.status,
      ]),
    );
    // 只有已加载过、并且未结束的运行进入终态时才算结束；首次打开已结束的运行不触发
    const wasActive = active.value;
    const data = await getWorkflowRun(runId);
    // 期间已卸载、或已发起更新的加载（轮询、停止、确认、切换运行），丢弃旧结果
    if (unmounted || current !== currentRefresh) {
      return;
    }
    failCount = 0;
    run.value = data;
    emit('change', data, statusMap.value);
    // 已展开的节点状态变化后，刷新输入输出
    data.nodes?.forEach((node) => {
      const rowKey = toRowKey(node.nodeKey, node.iterationIndex);
      if (
        expandedKeys.value.includes(rowKey) &&
        previousStatus.get(rowKey) !== node.status
      ) {
        loadNodeDetail(node.nodeKey, node.iterationIndex);
      }
    });
    if (isAiWorkflowRunning(data.status)) {
      pollTimer = setTimeout(refresh, POLL_INTERVAL);
    } else if (isAiWorkflowWaiting(data.status)) {
      pollTimer = setTimeout(refresh, WAITING_POLL_INTERVAL);
    } else if (wasActive) {
      emit('finished', data);
    }
  } catch {
    // 错误已由请求统一提示；还没加载到、或仍未结束时重试，连续失败超过上限后停止，避免一直提示
    if (
      unmounted ||
      current !== currentRefresh ||
      (run.value && !active.value)
    ) {
      return;
    }
    failCount++;
    if (failCount <= MAX_RETRY_COUNT) {
      pollTimer = setTimeout(refresh, RETRY_POLL_INTERVAL);
    } else {
      ElMessage.warning(
        '运行状态多次加载失败，已停止自动刷新，请稍后重新打开查看',
      );
    }
  } finally {
    if (current === currentRefresh) {
      loading.value = false;
    }
  }
}

/** 展开、收起节点行：展开时选中该节点，快照缺失或状态已变化时重新加载 */
function handleExpand(expanded: boolean, row: NodeRow) {
  if (!expanded) {
    expandedKeys.value = expandedKeys.value.filter(
      (item) => item !== row.rowKey,
    );
    return;
  }
  expandedKeys.value = [...expandedKeys.value, row.rowKey];
  selectedKey.value = row.nodeKey;
  if (
    row.status !== undefined &&
    nodeDetails.value[row.rowKey]?.status !== row.status
  ) {
    loadNodeDetail(row.nodeKey, row.iterationIndex);
  }
}

/** 表格展开状态变化：Element Plus 回传变化后的全部展开行 */
function handleExpandChange(row: NodeRow, expanded: boolean | NodeRow[]) {
  handleExpand(
    Array.isArray(expanded)
      ? expanded.some((item) => item.rowKey === row.rowKey)
      : expanded,
    row,
  );
}

/** 点击回放图中的节点：展开表格中对应的行；循环体内的节点展开最近一轮 */
function handleGraphNodeClick(nodeKey: string) {
  selectedKey.value = nodeKey;
  const rows = nodeRows.value.filter((item) => item.nodeKey === nodeKey);
  const row = rows[rows.length - 1];
  if (row && !expandedKeys.value.includes(row.rowKey)) {
    handleExpand(true, row);
  }
}

/** 停止运行：确认后停止，并刷新一次状态 */
async function handleStop() {
  if (!run.value) {
    return;
  }
  try {
    await confirm('确认停止本次运行？已发出的模型请求不会撤回。');
  } catch {
    return;
  }
  stopping.value = true;
  try {
    await stopWorkflowRun(run.value.id);
    ElMessage.success('已停止');
    await refresh();
  } finally {
    stopping.value = false;
  }
}

watch(
  () => props.runId,
  (runId) => {
    clearPoll();
    run.value = undefined;
    graph.value = { edges: [], nodes: [] };
    nodeDetails.value = {};
    nodeLoadingKeys.value = [];
    expandedKeys.value = [];
    selectedKey.value = undefined;
    failCount = 0;
    // 画布上不再保留上一次运行的节点状态
    emit('change', undefined, {});
    if (runId) {
      loadGraph(runId);
    }
    refresh();
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  unmounted = true;
  clearPoll();
});

defineExpose({ refresh, run, statusMap, stop: handleStop });
</script>

<template>
  <div v-loading="loading && !run">
    <template v-if="run">
      <ElDescriptions :column="column" border size="small">
        <ElDescriptionsItem label="运行编号">{{ run.id }}</ElDescriptionsItem>
        <ElDescriptionsItem label="状态">
          <DictTag
            :type="DICT_TYPE.AI_WORKFLOW_RUN_STATUS"
            :value="run.status"
          />
          <ElButton
            type="danger"
            v-if="
              (running || waiting) &&
              stoppable &&
              hasAccessByCodes(['ai1:workflow:test'])
            "
            class="ml-2"
            size="small"
            link
            :loading="stopping"
            @click="handleStop"
          >
            停止
          </ElButton>
        </ElDescriptionsItem>
        <ElDescriptionsItem label="工作流">
          {{ run.workflowName || '-' }}
          <span class="text-muted-foreground">#{{ run.workflowId }}</span>
        </ElDescriptionsItem>
        <ElDescriptionsItem label="耗时">
          {{ formatWorkflowDuration(run.duration) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="开始时间">
          {{ formatDateTime(run.startTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="结束时间">
          {{ run.endTime ? formatDateTime(run.endTime) : '-' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem
          v-if="run.errorMessage"
          label="错误信息"
          :span="column"
        >
          <span class="text-destructive whitespace-pre-wrap break-all">
            {{ run.errorMessage }}
          </span>
        </ElDescriptionsItem>
      </ElDescriptions>

      <div
        class="mt-3 grid gap-3"
        :class="column > 1 ? 'grid-cols-2' : 'grid-cols-1'"
      >
        <div>
          <div class="mb-1.5 text-[13px] font-semibold">输入</div>
          <pre :class="JSON_CLASS">{{ formatWorkflowJson(run.inputs) }}</pre>
        </div>
        <div>
          <div class="mb-1.5 text-[13px] font-semibold">输出</div>
          <pre :class="JSON_CLASS">{{ formatWorkflowJson(run.outputs) }}</pre>
        </div>
      </div>

      <!-- 等待人工确认：填写表单后继续，或终止运行；字段来自卡片自己加载的节点快照 -->
      <WorkflowRunConfirmCard
        v-if="waiting && waitingRow"
        :key="`${run.id}#${waitingRow.rowKey}`"
        :run-id="run.id"
        :node-key="waitingRow.nodeKey"
        :iteration-index="waitingRow.iterationIndex"
        :label="waitingRow.label"
        @submitted="refresh"
        @stop="handleStop"
      />

      <div
        v-if="showGraph && graph.nodes.length > 0"
        class="border-border mt-3 h-80 rounded border"
      >
        <WorkflowRunGraphViewer
          :graph="graph"
          :status-map="statusMap"
          :finished="!running"
          :selected-key="selectedKey"
          @node-click="handleGraphNodeClick"
        />
      </div>

      <div class="mb-1.5 mt-3 flex items-center justify-between">
        <span class="text-[13px] font-semibold">节点执行</span>
        <span v-if="running" class="text-primary text-xs">
          <IconifyIcon
            icon="lucide:loader-circle"
            class="mr-1 inline-block animate-spin align-[-2px]"
          />运行中，自动刷新
        </span>
        <span v-else-if="waiting" class="text-warning text-xs">
          等待确认，自动刷新
        </span>
      </div>
      <ElTable
        :data="nodeRows"
        :expand-row-keys="expandedKeys"
        :row-class-name="
          ({ row }: { row: NodeRow }) =>
            row.nodeKey === selectedKey ? 'bg-primary/5' : ''
        "
        border
        empty-text="暂无节点"
        row-key="rowKey"
        size="small"
        @expand-change="handleExpandChange"
      >
        <ElTableColumn type="expand">
          <template #default="{ row }">
            <div
              v-if="row.status === undefined"
              class="text-muted-foreground px-3 py-1 text-xs"
            >
              节点未执行，没有输入输出
            </div>
            <div v-else v-loading="nodeLoadingKeys.includes(row.rowKey)">
              <div class="px-3 py-1">
                <div
                  v-if="row.errorMessage"
                  class="text-destructive mb-2 whitespace-pre-wrap break-all text-xs"
                >
                  {{ row.errorMessage }}
                </div>
                <div class="text-muted-foreground mb-1 text-xs">节点输入</div>
                <pre :class="JSON_CLASS">{{
                  formatWorkflowJson(nodeDetails[row.rowKey]?.inputs)
                }}</pre>
                <div class="text-muted-foreground mb-1 mt-2 text-xs">
                  节点输出
                </div>
                <!-- 生图：预览图片；语音合成、生成音乐：播放音频；生成视频：播放视频 -->
                <ElImage
                  v-if="
                    row.nodeType === AiWorkflowNodeTypeEnum.IMAGE &&
                    getImageUrl(nodeDetails[row.rowKey]?.outputs)
                  "
                  class="mb-2 h-40 rounded"
                  fit="contain"
                  :preview-src-list="[
                    getImageUrl(nodeDetails[row.rowKey]?.outputs)!,
                  ]"
                  :src="getImageUrl(nodeDetails[row.rowKey]?.outputs)"
                  preview-teleported
                />
                <template
                  v-else-if="getMediaUrl(nodeDetails[row.rowKey]?.outputs)"
                >
                  <audio
                    v-if="AUDIO_NODE_TYPES.includes(row.nodeType)"
                    class="mb-2 block h-9 w-full max-w-80"
                    controls
                    preload="none"
                    :src="getMediaUrl(nodeDetails[row.rowKey]?.outputs)"
                  ></audio>
                  <video
                    v-else-if="row.nodeType === AiWorkflowNodeTypeEnum.VIDEO"
                    class="mb-2 block h-40 max-w-full rounded bg-black"
                    controls
                    preload="metadata"
                    :src="getMediaUrl(nodeDetails[row.rowKey]?.outputs)"
                  ></video>
                </template>
                <pre :class="JSON_CLASS">{{
                  formatWorkflowJson(nodeDetails[row.rowKey]?.outputs)
                }}</pre>
              </div>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="节点" min-width="180">
          <template #default="{ row }">
            <div class="truncate">
              {{ row.label }}
              <ElTag
                v-if="
                  row.iterationIndex !== undefined && row.iterationIndex >= 0
                "
                class="ml-1"
                type="info"
              >
                第 {{ row.iterationIndex + 1 }} 轮
              </ElTag>
            </div>
            <div class="text-muted-foreground truncate text-xs">
              {{ row.nodeKey }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="状态" width="100" align="center">
          <template #default="{ row }">
            <DictTag
              v-if="row.status !== undefined"
              :type="DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS"
              :value="row.status"
            />
            <!-- 没有运行记录：运行中为未开始，结束后为未执行 -->
            <ElTag v-else type="info">
              {{ active ? '未开始' : '未执行' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="耗时" width="110" align="right">
          <template #default="{ row }">
            {{ formatWorkflowDuration(row.duration) }}
            <div v-if="row.retryCount" class="text-warning text-xs">
              重试 {{ row.retryCount }} 次
            </div>
          </template>
        </ElTableColumn>
      </ElTable>
    </template>
    <ElEmpty v-else-if="!loading" description="暂无运行记录" />
  </div>
</template>

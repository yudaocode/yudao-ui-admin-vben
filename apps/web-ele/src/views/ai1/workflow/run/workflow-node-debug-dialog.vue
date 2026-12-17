<!-- AI 工作流：单节点试跑弹窗。按当前画布只执行一个节点：手填它引用的上游输出，同步展示输入、输出；不落运行记录 -->
<script lang="ts" setup>
import type { WorkflowNodeDebugData } from './types';

import type { AiWorkflowNodeDebugRespVO } from '#/api/ai1/workflow/run';
import type {
  WorkflowGraph,
  WorkflowGraphNode,
} from '#/views/ai1/workflow/utils';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { formatMsDuration } from '@vben/utils';

import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElInput,
  ElMessage,
} from 'element-plus';

import { debugWorkflowNode } from '#/api/ai1/workflow/run';
import { DictTag } from '#/components/dict-tag';
import { formatWorkflowJson } from '#/views/ai1/utils';
import { getWorkflowNodeLabel } from '#/views/ai1/workflow/utils';

defineOptions({ name: 'AiWorkflowNodeDebugDialog' });

const JSON_CLASS =
  'm-0 max-h-60 overflow-auto whitespace-pre-wrap break-all rounded bg-muted px-2.5 py-2 font-mono text-xs leading-normal';
const STATE_PLACEHOLDER =
  'key 为节点编号，value 为该节点的输出，例如 {"start": {"city": "杭州"}}';
const REFERENCE_PATTERN = /\{\{\s*([\w-]+)\.([\w-]+(?:\.[\w-]+)*)\s*\}\}/g; // 引用表达式：{{节点编号.字段路径}}，同后端 AiWorkflowGraphParser 的引用格式

const running = ref(false); // 试跑中
const workflowId = ref<number | string>(); // 工作流编号
const graph = ref<WorkflowGraph>(); // 打开时的画布图
const node = ref<WorkflowGraphNode>(); // 试跑的节点
const stateText = ref(''); // 手填的上游输出（JSON）
const result = ref<AiWorkflowNodeDebugRespVO>(); // 最近一次试跑结果
let pendingRun: Promise<AiWorkflowNodeDebugRespVO> | undefined; // 进行中的试跑：重新打开弹窗时丢弃，未返回的结果不再回写

const nodeLabel = computed(() =>
  node.value ? getWorkflowNodeLabel(node.value) : '',
);

/** 收集配置里的全部引用，生成上游输出的骨架：节点编号 → 字段路径（多级字段生成嵌套对象） */
function buildStateSkeleton(config: Record<string, any> | undefined) {
  const state: Record<string, any> = {};
  const text = JSON.stringify(config || {});
  for (const match of text.matchAll(REFERENCE_PATTERN)) {
    const path = match[2]!.split('.');
    let target = (state[match[1]!] ??= {});
    path.forEach((key, index) => {
      if (index === path.length - 1) {
        target[key] ??= '';
        return;
      }
      if (typeof target[key] !== 'object' || target[key] === null) {
        target[key] = {};
      }
      target = target[key];
    });
  }
  return state;
}

/** 按当前节点配置重新生成上游输出 */
function resetState() {
  stateText.value = JSON.stringify(
    buildStateSkeleton(node.value?.data?.config),
    null,
    2,
  );
}

const [Modal, modalApi] = useVbenModal({
  footer: false,
  onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      pendingRun = undefined;
      running.value = false;
      return;
    }
    const data = modalApi.getData() as WorkflowNodeDebugData;
    const target = data.graph.nodes.find((item) => item.id === data.nodeId);
    if (!target) {
      ElMessage.warning('节点不存在，请刷新画布后重试');
      modalApi.close();
      return;
    }
    workflowId.value = data.workflowId;
    graph.value = data.graph;
    node.value = target;
    result.value = undefined;
    resetState();
    modalApi.setState({ title: `单节点试跑 · ${nodeLabel.value}` });
  },
});

/** 试跑：上游输出需为 JSON 对象 */
async function handleRun() {
  let state: Record<string, any>;
  try {
    state = stateText.value.trim() ? JSON.parse(stateText.value) : {};
  } catch {
    ElMessage.error('上游输出不是合法的 JSON');
    return;
  }
  if (typeof state !== 'object' || state === null || Array.isArray(state)) {
    ElMessage.error('上游输出需为 JSON 对象，key 为节点编号');
    return;
  }
  running.value = true;
  const run = (pendingRun = debugWorkflowNode({
    workflowId: workflowId.value!,
    graph: JSON.stringify(graph.value),
    nodeKey: node.value!.id,
    state,
  }));
  try {
    const data = await run;
    if (run === pendingRun) {
      result.value = data;
    }
  } finally {
    if (run === pendingRun) {
      pendingRun = undefined;
      running.value = false;
    }
  }
}
</script>

<template>
  <Modal class="w-[760px]">
    <div data-testid="workflow-node-debug-dialog">
      <div class="mb-2 flex items-center justify-between">
        <span class="text-[13px] font-semibold">上游输出</span>
        <ElButton type="primary" link size="small" @click="resetState">
          按引用重新生成
        </ElButton>
      </div>
      <ElInput
        type="textarea"
        v-model="stateText"
        :rows="8"
        class="font-mono"
        :placeholder="STATE_PLACEHOLDER"
        data-testid="workflow-node-debug-state"
      />
      <div class="text-muted-foreground mt-1.5 text-xs leading-5">
        已按节点配置里的
        <span v-pre>{{ 节点编号.字段 }}</span>
        引用生成骨架；只执行这一个节点，不会运行上下游，也不会产生运行记录。
      </div>

      <template v-if="result">
        <ElDescriptions class="mt-3" :column="2" border size="small">
          <ElDescriptionsItem label="状态">
            <DictTag
              :type="DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS"
              :value="result.status"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="耗时">
            {{ formatMsDuration(result.duration) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem
            v-if="result.errorMessage"
            label="错误信息"
            :span="2"
          >
            <span class="text-destructive whitespace-pre-wrap break-all">
              {{ result.errorMessage }}
            </span>
          </ElDescriptionsItem>
        </ElDescriptions>
        <div class="mt-3 grid grid-cols-2 gap-3">
          <div>
            <div class="mb-1.5 text-[13px] font-semibold">输入</div>
            <pre :class="JSON_CLASS" data-testid="workflow-node-debug-inputs">{{
              formatWorkflowJson(result.inputs)
            }}</pre>
          </div>
          <div>
            <div class="mb-1.5 text-[13px] font-semibold">输出</div>
            <pre
              :class="JSON_CLASS"
              data-testid="workflow-node-debug-outputs"
              >{{ formatWorkflowJson(result.outputs) }}</pre>
          </div>
        </div>
      </template>
      <div class="mt-4 flex justify-end gap-2">
        <ElButton @click="modalApi.close()">关 闭</ElButton>
        <ElButton type="primary" :loading="running" @click="handleRun">
          试 跑
        </ElButton>
      </div>
    </div>
  </Modal>
</template>

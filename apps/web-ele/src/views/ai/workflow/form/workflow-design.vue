<!-- AI 工作流：画布设计。画布编辑、完整校验、按当前画布调试与运行记录；校验、调试、运行记录的入口在设计页顶栏 -->
<script lang="ts" setup>
import type { Ref } from 'vue';

import type {
  WorkflowNodeDebugData,
  WorkflowRunDrawerData,
  WorkflowRunRecordData,
} from '../run/types';

import type {
  AiWorkflowGraphError,
  AiWorkflowResourceNames,
} from '#/api/ai/workflow';
import type { AiWorkflowRunRespVO } from '#/api/ai/workflow/run';
import type { WorkflowGraph } from '#/views/ai/workflow/utils';

import { computed, inject, ref } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenDrawer, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { ElAlert, ElButton, ElMessage } from 'element-plus';

import { validateWorkflow as validateWorkflowApi } from '#/api/ai/workflow';
import { validateWorkflowGraph } from '#/views/ai/workflow/utils';

import WorkflowNodeDebugDialog from '../run/workflow-node-debug-dialog.vue';
import WorkflowRunDrawer from '../run/workflow-run-drawer.vue';
import WorkflowRunRecordList from '../run/workflow-run-record-list.vue';
import WorkflowGraphEditor from './workflow-graph-editor.vue';

defineOptions({ name: 'AiWorkflowDesign' });

defineProps<{
  fullscreen?: boolean; // 设计页是否全屏
  resourceNames?: AiWorkflowResourceNames; // 工作流图引用资源的名称，只用于节点摘要
}>();

const emit = defineEmits<{
  change: []; // 画布有变化（已防抖）
  ready: []; // 画布加载完成
  toggleFullscreen: []; // 切换全屏
}>();

const formData = defineModel<Record<string, any>>(); // 工作流表单，用于取编号与名称

const { hasAccessByCodes } = useAccess();

const graphEditorRef = ref<InstanceType<typeof WorkflowGraphEditor>>(); // 画布编辑器
const workflowData = inject<Ref<any>>('workflowData')!; // 工作流图，由 form/index.vue 提供，画布加载时使用
const graphErrors = ref<AiWorkflowGraphError[]>([]); // 最近一次运行前校验的错误

const [RunDrawer, runDrawerApi] = useVbenDrawer({
  connectedComponent: WorkflowRunDrawer,
});
const [RecordModal, recordModalApi] = useVbenModal({
  connectedComponent: WorkflowRunRecordList,
  destroyOnClose: true,
});
const [NodeDebugModal, nodeDebugModalApi] = useVbenModal({
  connectedComponent: WorkflowNodeDebugDialog,
  destroyOnClose: true,
});

const workflowId = computed<number | undefined>(() => formData.value?.id); // 运行记录关联已保存的工作流；新建未保存时为空

/** 获取当前编辑器中的流程数据 */
function getEditorData() {
  return graphEditorRef.value!.getData() as WorkflowGraph;
}

/**
 * 运行前完整校验：先做前端基础校验；有设计权限时再调用后端 validate 拿完整错误列表。
 * /run/debug 执行前后端仍会再校验一次
 */
async function validateBeforeRun(graph: WorkflowGraph) {
  // 有校验权限时以后端的完整校验为准（错误带节点、连线、字段，可以定位）；前端基础校验的错误后端没有报出时追加在后面
  let errors: AiWorkflowGraphError[] = [];
  const errorMessage = validateWorkflowGraph(graph);
  if (hasAccessByCodes(['ai:workflow:create', 'ai:workflow:update'])) {
    const result = await validateWorkflowApi({ graph: JSON.stringify(graph) });
    errors = result.valid ? [] : result.errors || [];
  }
  if (errorMessage && !errors.some((item) => item.message === errorMessage)) {
    errors = [...errors, { message: errorMessage }];
  }
  graphErrors.value = errors;
  graphEditorRef.value?.markErrors(errors);
  if (errors.length > 0) {
    ElMessage.error(`校验未通过：${errors[0]!.message}`);
  }
  return errors.length === 0;
}

/** 校验当前画布：通过时提示，未通过时列出全部错误并在画布上标红 */
async function validateGraph() {
  if (await validateBeforeRun(getEditorData())) {
    ElMessage.success('校验通过');
  }
}

/** 运行记录：查看当前工作流的历史运行 */
function openRecords() {
  if (!workflowId.value) {
    return;
  }
  recordModalApi
    .setData({
      workflowId: workflowId.value,
      workflowName: formData.value?.name,
    } satisfies WorkflowRunRecordData)
    .open();
}

/** 调试：运行当前画布（可未保存修改）；运行记录需关联已保存的工作流 */
function openDebug() {
  if (!workflowId.value) {
    ElMessage.warning('新建的工作流需先保存，保存后才能调试');
    return;
  }
  runDrawerApi
    .setData({
      mode: 'debug',
      graph: getEditorData(),
      getGraph: getEditorData,
      beforeRun: validateBeforeRun,
      workflowId: workflowId.value,
      workflowName: formData.value?.name,
      onChange: handleRunChange,
    } satisfies WorkflowRunDrawerData)
    .open();
}

/** 单节点试跑：按当前画布（可未保存修改）只执行一个节点；与调试一样需工作流已保存、有调试权限 */
function openNodeDebug(nodeId: string) {
  if (!hasAccessByCodes(['ai:workflow:test'])) {
    ElMessage.warning('没有调试权限，无法试跑节点');
    return;
  }
  if (!workflowId.value) {
    ElMessage.warning('新建的工作流需先保存，保存后才能试跑节点');
    return;
  }
  nodeDebugModalApi
    .setData({
      workflowId: workflowId.value,
      graph: getEditorData(),
      nodeId,
    } satisfies WorkflowNodeDebugData)
    .open();
}

/** 运行进度：画布节点按运行状态着色 */
function handleRunChange(
  _run: AiWorkflowRunRespVO | undefined,
  statusMap: Record<string, number>,
) {
  graphEditorRef.value?.setRunStatus(statusMap);
}

/** 关闭错误列表：同时清除画布上的错误标记 */
function clearErrors() {
  graphErrors.value = [];
  graphEditorRef.value?.markErrors([]);
}

/** 错误定位：节点、连线、字段 */
function formatErrorLocation(item: AiWorkflowGraphError) {
  const parts: string[] = [];
  if (item.nodeId) {
    parts.push(`节点 ${item.nodeId}`);
  }
  if (item.edgeId) {
    parts.push(`连线 ${item.edgeId}`);
  }
  if (item.field) {
    parts.push(`字段 ${item.field}`);
  }
  return parts.join(' · ') || '整个工作流';
}

/** 供设计页顶栏调用：校验、调试、运行记录、读取画布 */
defineExpose({ validateGraph, openDebug, openRecords, getData: getEditorData });
</script>

<template>
  <div class="relative h-full w-full">
    <WorkflowGraphEditor
      ref="graphEditorRef"
      :graph="workflowData"
      :resource-names="resourceNames"
      :fullscreen="fullscreen"
      @ready="emit('ready')"
      @change="emit('change')"
      @toggle-fullscreen="emit('toggleFullscreen')"
      @debug-node="openNodeDebug"
    />

    <!-- 校验未通过：列出全部错误，点击定位到节点；画布中对应节点、连线已标红 -->
    <div
      v-if="graphErrors.length > 0"
      class="bg-card border-border absolute bottom-14 left-3 z-10 max-h-60 w-[420px] overflow-y-auto rounded-lg border p-3 shadow-md"
      data-testid="workflow-graph-errors"
    >
      <div class="mb-2 flex items-center justify-between">
        <span class="text-destructive">
          校验未通过，共 {{ graphErrors.length }} 处问题
        </span>
        <ElButton link size="small" @click="clearErrors">
          <IconifyIcon icon="ep:close" />
        </ElButton>
      </div>
      <ElAlert
        :closable="false"
        v-for="(item, index) in graphErrors"
        :key="index"
        class="mb-1.5"
        :class="{ 'cursor-pointer': item.nodeId }"
        type="error"
        :title="item.message"
        :description="formatErrorLocation(item)"
        @click="item.nodeId && graphEditorRef?.selectNode(item.nodeId)"
      />
    </div>

    <!-- 运行抽屉：调试当前画布，运行进度回写画布节点状态 -->
    <RunDrawer />
    <!-- 运行记录：查看当前工作流的历史运行 -->
    <RecordModal />
    <!-- 单节点试跑：按当前画布只执行一个节点 -->
    <NodeDebugModal />
  </div>
</template>

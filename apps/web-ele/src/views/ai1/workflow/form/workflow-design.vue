<script lang="ts" setup>
import type { Ref } from 'vue';

import type { WorkflowRunDrawerData } from '../run/types';

import type { AiWorkflowGraphError } from '#/api/ai1/workflow';
import type { AiWorkflowRunRespVO } from '#/api/ai1/workflow/run';
import type { WorkflowGraph } from '#/views/ai1/workflow/utils';

import { computed, inject, ref } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenDrawer, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { ElAlert, ElButton, ElMessage } from 'element-plus';

import { validateWorkflow as validateWorkflowApi } from '#/api/ai1/workflow';
import { validateWorkflowGraph } from '#/views/ai1/workflow/utils';

import WorkflowRunDrawer from '../run/workflow-run-drawer.vue';
import WorkflowRunRecordList from '../run/workflow-run-record-list.vue';
import WorkflowGraphEditor from './workflow-graph-editor.vue';

/** AI 工作流：设计步骤。画布编辑、运行前完整校验、按当前画布调试与运行记录 */
defineOptions({ name: 'AiWorkflowDesign' });

/** 工作流表单（由 form/index.vue 通过 v-model 传入），用于取编号与名称 */
const formData = defineModel<Record<string, any>>();

const { hasAccessByCodes } = useAccess();

const graphEditorRef = ref<InstanceType<typeof WorkflowGraphEditor>>(); // 画布编辑器
const workflowData = inject<Ref<any>>('workflowData')!; // 工作流图，由 form/index.vue 提供，保存时提交
const graphErrors = ref<AiWorkflowGraphError[]>([]); // 最近一次运行前校验的错误

const [RunDrawer, runDrawerApi] = useVbenDrawer({
  connectedComponent: WorkflowRunDrawer,
});
const [RecordModal, recordModalApi] = useVbenModal({
  connectedComponent: WorkflowRunRecordList,
  destroyOnClose: true,
});

/** 运行记录关联已保存的工作流；新建未保存时为空 */
const workflowId = computed<number | string | undefined>(
  () => formData.value?.id,
);

/** 获取当前编辑器中的流程数据 */
function getEditorData() {
  return graphEditorRef.value!.getData() as WorkflowGraph;
}

/**
 * 运行前完整校验：先做前端基础校验；有设计权限时再调用后端 validate 拿完整错误列表。
 * 只有查询、测试权限的只读角色没有 validate 权限，跳过后端校验，由 /run/debug 执行前再校验一次
 */
async function validateBeforeRun(graph: WorkflowGraph) {
  let errors: AiWorkflowGraphError[];
  const errorMessage = validateWorkflowGraph(graph);
  if (errorMessage) {
    errors = [{ message: errorMessage }];
  } else if (hasAccessByCodes(['ai1:workflow:create', 'ai1:workflow:update'])) {
    const result = await validateWorkflowApi({ graph: JSON.stringify(graph) });
    errors = result.valid ? [] : result.errors || [];
  } else {
    errors = [];
  }
  graphErrors.value = errors;
  graphEditorRef.value?.markErrors(errors);
  if (errors.length > 0) {
    ElMessage.error(`校验未通过：${errors[0]!.message}`);
  }
  return errors.length === 0;
}

/** 调试：运行当前画布（可未保存修改）；运行记录需关联已保存的工作流 */
function openDebug() {
  if (!workflowId.value) {
    ElMessage.warning(
      '新建的工作流需先保存；保存后在列表中「修改」进入调试，或直接「运行」',
    );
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

/** 打开运行记录 */
function openRecords() {
  recordModalApi
    .setData({
      workflowId: workflowId.value,
      workflowName: formData.value?.name,
    })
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
  if (item.nodeId) parts.push(`节点 ${item.nodeId}`);
  if (item.edgeId) parts.push(`连线 ${item.edgeId}`);
  if (item.field) parts.push(`字段 ${item.field}`);
  return parts.join(' · ') || '整个工作流';
}

/** 表单校验：同步画布数据并做基础校验；拓扑、引用等完整校验由后端负责 */
async function validate() {
  if (!workflowData.value) {
    throw new Error('请设计流程');
  }
  workflowData.value = getEditorData();
  const errorMessage = validateWorkflowGraph(workflowData.value);
  if (errorMessage) {
    throw new Error(errorMessage);
  }
  return true;
}

defineExpose({ validate });
</script>

<template>
  <div class="relative h-[700px] w-full">
    <WorkflowGraphEditor ref="graphEditorRef" :graph="workflowData" />
    <div class="absolute right-8 top-8 z-10 flex items-center gap-2.5">
      <ElButton
        v-if="hasAccessByCodes(['ai1:workflow:query'])"
        :disabled="!workflowId"
        @click="openRecords"
      >
        <IconifyIcon icon="lucide:list" class="mr-1 inline-block" />
        运行记录
      </ElButton>
      <ElButton
        v-if="hasAccessByCodes(['ai1:workflow:test'])"
        type="primary"
        @click="openDebug"
      >
        <IconifyIcon icon="lucide:play" class="mr-1 inline-block" />
        调试
      </ElButton>
    </div>

    <!-- 校验未通过：列出全部错误，点击定位到节点；画布中对应节点、连线已标红 -->
    <div
      v-if="graphErrors.length > 0"
      class="bg-card absolute bottom-4 left-4 z-10 max-h-60 w-[420px] overflow-y-auto rounded-md p-3 shadow-md"
    >
      <div class="mb-2 flex items-center justify-between">
        <span class="text-destructive">
          校验未通过，共 {{ graphErrors.length }} 处问题
        </span>
        <ElButton link size="small" @click="clearErrors">
          <IconifyIcon icon="lucide:x" />
        </ElButton>
      </div>
      <ElAlert
        v-for="(item, index) in graphErrors"
        :key="index"
        class="mb-1.5"
        :class="{ 'cursor-pointer': item.nodeId }"
        type="error"
        :title="item.message"
        :description="formatErrorLocation(item)"
        :closable="false"
        show-icon
        @click="item.nodeId && graphEditorRef?.selectNode(item.nodeId)"
      />
    </div>

    <!-- 运行抽屉：调试当前画布，运行进度回写画布节点状态 -->
    <RunDrawer />
    <!-- 运行记录：查看当前工作流的历史运行 -->
    <RecordModal />
  </div>
</template>

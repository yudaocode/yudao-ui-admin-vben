<!-- AI 工作流：画布节点卡片。按节点分组着色；条件分支、意图识别按分支（意图）渲染多个出边端口，端口编号即 edge.sourceHandle -->
<script lang="ts" setup>
import { computed, inject, nextTick, watch } from 'vue';

import { AiWorkflowNodeTypeEnum, DICT_TYPE } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { Handle, Position, useVueFlow } from '@vue-flow/core';

import { DictTag } from '#/components/dict-tag';
import {
  getRunBorderClass,
  getWorkflowNodeMeta,
  getWorkflowRouteHandles,
  isWorkflowRouteNode,
  WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES,
  WORKFLOW_NODE_CARD_ACTIONS_KEY,
} from '#/views/ai/workflow/utils';

defineOptions({ name: 'AiWorkflowNodeCard' });

const props = defineProps<{
  config: Record<string, any>;
  dimmed?: boolean; // 运行回放中未执行的节点
  id: string;
  invalid?: boolean; // 校验未通过
  label: string;
  runStatus?: number; // 最近一次运行中该节点的状态，用于高亮
  selected?: boolean;
  summary: string;
  type: string;
}>();

const SUMMARY_HEAD_MAX_LENGTH = 24; // 摘要里「名称：内容」的名称超过这个长度时不拆行

const { updateNodeInternals } = useVueFlow();
const actions = inject(WORKFLOW_NODE_CARD_ACTIONS_KEY, undefined); // 编辑器提供的操作；只读画布为空

const meta = computed(() => getWorkflowNodeMeta(props.type));
const debuggable = computed(
  () =>
    !!actions && !WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES.includes(props.type),
); // 是否显示「试跑」：编辑器画布上，开始、循环、人工确认以外的节点
const routeHandles = computed(() =>
  getWorkflowRouteHandles(props.type, props.config),
);

const summaryLines = computed(() => {
  const index = props.summary.indexOf('：');
  return index > 0 && index <= SUMMARY_HEAD_MAX_LENGTH
    ? {
        head: props.summary.slice(0, index),
        body: props.summary.slice(index + 1),
      }
    : { head: '', body: props.summary };
}); // 关键配置分行：摘要为「名称：内容」时拆成两行，否则整段作为内容

const borderClass = computed(() => {
  if (props.invalid) {
    return 'border-destructive';
  }
  if (props.selected) {
    return 'border-primary';
  }
  return getRunBorderClass(props.runStatus) || 'border-border';
}); // 边框颜色：校验错误 > 选中 > 运行状态 > 默认

/** 点击连接点旁的「+」：让编辑器在这个出口后面插入节点 */
function handleInsert(event: MouseEvent, handleId?: string) {
  actions?.openInsert(props.id, handleId, event.currentTarget as HTMLElement);
}

/** 分支、意图增删后，通知 Vue Flow 重新计算端口位置 */
watch(
  () => routeHandles.value.map((handle) => handle.id).join(','),
  () => nextTick(() => updateNodeInternals([props.id])),
);
</script>

<template>
  <div
    class="bg-card group relative w-[220px] rounded-lg border pb-2 shadow-sm"
    :class="[borderClass, { 'opacity-50': dimmed }]"
    :data-node-id="id"
    data-testid="workflow-node-card"
  >
    <!-- 顶部色条：节点所在分组的颜色 -->
    <div
      class="h-[3px] rounded-t-[7px]"
      :style="{ backgroundColor: meta.color }"
    ></div>
    <Handle
      v-if="type !== AiWorkflowNodeTypeEnum.START"
      type="target"
      :position="Position.Left"
    />
    <!-- 悬停时卡片右上角的「试跑」：单节点试跑；位于上边缘，避开右侧连接点旁的「+」 -->
    <button
      v-if="debuggable"
      type="button"
      class="nodrag nopan border-primary bg-card text-primary hover:bg-primary/10 absolute -top-2.5 right-2 flex h-5 cursor-pointer items-center gap-0.5 rounded-full border px-1.5 text-[11px] leading-[18px] opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
      aria-label="单节点试跑"
      title="单节点试跑"
      data-testid="workflow-node-debug"
      @click.stop="actions?.openDebug(id)"
    >
      <IconifyIcon icon="ep:video-play" class="size-3" />
      试跑
    </button>
    <div class="px-2.5 pt-2">
      <div class="flex items-center gap-2">
        <span
          class="flex size-[26px] shrink-0 items-center justify-center rounded-md text-white"
          :style="{ backgroundColor: meta.color }"
        >
          <IconifyIcon :icon="meta.icon" class="size-[15px]" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="truncate text-[13px] font-semibold leading-[18px]">
            {{ label }}
          </div>
          <div
            class="text-muted-foreground truncate text-[11px] leading-4 opacity-80"
          >
            {{ id }}
          </div>
        </div>
        <DictTag
          v-if="runStatus !== undefined"
          :type="DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS"
          :value="runStatus"
        />
      </div>
      <!-- 关键配置：「名称：内容」拆成两行，内容最多两行 -->
      <div
        v-if="summaryLines.head"
        class="bg-muted mt-1.5 truncate rounded px-1.5 py-0.5 text-xs leading-[18px]"
      >
        {{ summaryLines.head }}
      </div>
      <div
        v-if="summaryLines.body"
        class="text-muted-foreground mt-1 line-clamp-2 break-all text-xs leading-[18px]"
      >
        {{ summaryLines.body }}
      </div>
    </div>
    <!-- 条件分支、意图识别：每个分支（意图）一个出边端口 -->
    <template v-if="isWorkflowRouteNode(type)">
      <div
        v-for="handle in routeHandles"
        :key="handle.id"
        class="border-border/60 relative mt-1 border-t border-dashed px-2.5 pt-1 text-right text-xs"
      >
        <div class="truncate">{{ handle.label }}</div>
        <Handle :id="handle.id" type="source" :position="Position.Right" />
        <button
          v-if="actions"
          type="button"
          class="nodrag nopan bg-primary absolute -right-7 top-1/2 flex size-[18px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-none p-0 text-white opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
          :aria-label="`从「${handle.label}」插入节点`"
          data-testid="workflow-node-insert"
          :data-handle-id="handle.id"
          @click.stop="handleInsert($event, handle.id)"
        >
          <IconifyIcon icon="ep:plus" class="size-3" />
        </button>
      </div>
    </template>
    <template v-else-if="type !== AiWorkflowNodeTypeEnum.END">
      <Handle type="source" :position="Position.Right" />
      <!-- 连接点旁的「+」：在这个节点后面插入节点 -->
      <button
        v-if="actions"
        type="button"
        class="nodrag nopan bg-primary absolute -right-7 top-1/2 flex size-[18px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-none p-0 text-white opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
        aria-label="在后面插入节点"
        data-testid="workflow-node-insert"
        @click.stop="handleInsert($event)"
      >
        <IconifyIcon icon="ep:plus" class="size-3" />
      </button>
    </template>
  </div>
</template>

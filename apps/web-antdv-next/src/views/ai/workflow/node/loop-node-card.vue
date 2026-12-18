<!-- AI 工作流：画布上的循环容器。体内节点是它的子节点（parentNode），拖到边缘时容器自动扩大 -->
<script lang="ts" setup>
import { computed, inject } from 'vue';

import { AiWorkflowNodeTypeEnum, DICT_TYPE } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { Handle, Position } from '@vue-flow/core';

import { DictTag } from '#/components/dict-tag';
import {
  getRunBorderClass,
  getWorkflowNodeMeta,
  WORKFLOW_NODE_CARD_ACTIONS_KEY,
} from '#/views/ai/workflow/utils';

defineOptions({ name: 'AiWorkflowLoopNodeCard' });

const props = defineProps<{
  dimmed?: boolean; // 运行回放中未执行
  id: string;
  invalid?: boolean; // 校验未通过
  label: string;
  readonly?: boolean; // 运行回放：不显示添加提示
  runStatus?: number; // 最近一次运行中该节点的状态，用于高亮
  selected?: boolean;
  summary: string;
}>();

const meta = getWorkflowNodeMeta(AiWorkflowNodeTypeEnum.LOOP);
const actions = inject(WORKFLOW_NODE_CARD_ACTIONS_KEY, undefined); // 编辑器提供的操作；只读画布为空

const borderClass = computed(() => {
  if (props.invalid) {
    return 'border-destructive';
  }
  if (props.selected) {
    return 'border-primary';
  }
  return getRunBorderClass(props.runStatus) || 'border-primary/40';
}); // 边框颜色：校验错误 > 选中 > 运行状态 > 默认

/** 点击连接点旁的「+」：在循环后面插入节点 */
function handleInsert(event: MouseEvent) {
  actions?.openInsert(props.id, undefined, event.currentTarget as HTMLElement);
}
</script>

<template>
  <div
    class="bg-primary/5 group relative flex h-full w-full flex-col rounded-lg border-2"
    :class="[borderClass, { 'opacity-50': dimmed }]"
    :data-node-id="id"
    data-testid="workflow-node-card"
  >
    <Handle type="target" :position="Position.Left" />
    <div class="px-3 pt-2">
      <div class="flex items-center justify-between gap-2">
        <span class="flex min-w-0 items-center gap-2 text-[13px] font-semibold">
          <span
            class="flex size-[22px] shrink-0 items-center justify-center rounded text-white"
            :style="{ backgroundColor: meta.color }"
          >
            <IconifyIcon :icon="meta.icon" class="size-[13px]" />
          </span>
          <span class="truncate">{{ label }}</span>
        </span>
        <span class="text-muted-foreground truncate text-xs">{{ id }}</span>
      </div>
      <div class="text-muted-foreground mt-1 truncate text-xs">
        {{ summary }}
      </div>
      <div v-if="runStatus !== undefined" class="mt-1">
        <DictTag
          :type="DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS"
          :value="runStatus"
        />
      </div>
    </div>
    <div
      class="border-border text-muted-foreground m-2 flex-1 rounded-md border border-dashed p-2 text-xs"
    >
      <span v-if="!readonly">
        循环体：选中本循环后从节点库添加节点；每轮从入口执行到出口后回到循环
      </span>
    </div>
    <Handle type="source" :position="Position.Right" />
    <!-- 连接点旁的「+」：在循环后面插入节点 -->
    <button
      v-if="actions"
      type="button"
      class="nodrag nopan bg-primary absolute -right-7 top-1/2 flex size-[18px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-none p-0 text-white opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
      aria-label="在后面插入节点"
      data-testid="workflow-node-insert"
      @click.stop="handleInsert"
    >
      <IconifyIcon icon="ep:plus" class="size-3" />
    </button>
  </div>
</template>

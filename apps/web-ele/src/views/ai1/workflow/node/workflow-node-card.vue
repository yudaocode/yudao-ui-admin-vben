<script lang="ts" setup>
import { computed, nextTick, watch } from 'vue';

import { AiWorkflowNodeTypeEnum, DICT_TYPE } from '@vben/constants';

import { Handle, Position, useVueFlow } from '@vue-flow/core';

import { DictTag } from '#/components/dict-tag';

import { getConditionHandles } from './constants';
import { getRunBorderClass } from './run-status';

/** AI 工作流：画布节点卡片。条件节点按分支渲染多个出边端口，端口编号即 edge.sourceHandle */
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

const { updateNodeInternals } = useVueFlow();

const conditionHandles = computed(() => getConditionHandles(props.config));

/** 边框颜色：校验错误 > 选中 > 运行状态 > 默认 */
const borderClass = computed(() => {
  if (props.invalid) {
    return 'border-destructive';
  }
  if (props.selected) {
    return 'border-primary';
  }
  return getRunBorderClass(props.runStatus) || 'border-border';
});

/** 分支增删后，通知 Vue Flow 重新计算端口位置 */
watch(
  () => conditionHandles.value.map((handle) => handle.id).join(','),
  () => nextTick(() => updateNodeInternals([props.id])),
);
</script>

<template>
  <div
    class="bg-card w-[220px] rounded-md border py-2"
    :class="[borderClass, { 'opacity-50': dimmed }]"
  >
    <Handle
      v-if="type !== AiWorkflowNodeTypeEnum.START"
      type="target"
      :position="Position.Left"
    />
    <div class="px-3">
      <div class="flex items-center justify-between gap-2">
        <span class="truncate text-[13px] font-semibold">{{ label }}</span>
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
    <!-- 条件节点：每个分支一个出边端口 -->
    <template v-if="type === AiWorkflowNodeTypeEnum.CONDITION">
      <div
        v-for="handle in conditionHandles"
        :key="handle.id"
        class="border-border/60 relative mt-1 border-t border-dashed px-3 pt-1 text-right text-xs"
      >
        {{ handle.label }}
        <Handle :id="handle.id" type="source" :position="Position.Right" />
      </div>
    </template>
    <Handle
      v-else-if="type !== AiWorkflowNodeTypeEnum.END"
      type="source"
      :position="Position.Right"
    />
  </div>
</template>

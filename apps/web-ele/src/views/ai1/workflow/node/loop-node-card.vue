<script lang="ts" setup>
import { computed } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { Handle, Position } from '@vue-flow/core';

import { DictTag } from '#/components/dict-tag';
import { getRunBorderClass } from '#/views/ai1/workflow/utils';

/** AI 工作流：画布上的循环容器。体内节点是它的子节点（parentNode），拖到边缘时容器自动扩大 */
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

/** 边框颜色：校验错误 > 选中 > 运行状态 > 默认 */
const borderClass = computed(() => {
  if (props.invalid) {
    return 'border-destructive';
  }
  if (props.selected) {
    return 'border-primary';
  }
  return getRunBorderClass(props.runStatus) || 'border-primary/40';
});
</script>

<template>
  <div
    class="bg-primary/5 flex h-full w-full flex-col rounded-lg border-2"
    :class="[borderClass, { 'opacity-50': dimmed }]"
  >
    <Handle type="target" :position="Position.Left" />
    <div class="px-3 pt-2">
      <div class="flex items-center justify-between gap-2">
        <span class="truncate text-[13px] font-semibold">
          <IconifyIcon
            icon="lucide:repeat"
            class="mr-1 inline-block align-[-2px]"
          />{{ label }}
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
        循环体：选中本循环后点击左侧节点添加；每轮从入口执行到出口后回到循环
      </span>
    </div>
    <Handle type="source" :position="Position.Right" />
  </div>
</template>

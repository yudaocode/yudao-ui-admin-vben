<!-- AI 工作流：节点库浮层。按分组列出可添加的节点，支持搜索；点击添加，或拖拽到画布 -->
<script lang="ts" setup>
import { computed, ref } from 'vue';

import { AiWorkflowNodeTypeLabels } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { Button, Input, Tooltip } from 'ant-design-vue';

import {
  getWorkflowNodeMeta,
  WORKFLOW_ADDABLE_NODE_TYPES,
  WORKFLOW_NODE_DRAG_DATA_TYPE,
  WORKFLOW_NODE_GROUPS,
} from '#/views/ai1/workflow/utils';

defineOptions({ name: 'AiWorkflowNodeLibrary' });

defineProps<{
  disabledTypes?: string[]; // 不能添加的节点类型：循环体内不能再放循环
  loopId?: string; // 新节点会放进的循环编号
  title?: string; // 标题：从连接点插入时为「插入节点」
}>();

const emit = defineEmits<{
  add: [type: string];
  close: [];
}>();

const keyword = ref(''); // 搜索关键字：匹配节点名称、类型、说明

const visibleGroups = computed(() => {
  const text = keyword.value.trim().toLowerCase();
  return WORKFLOW_NODE_GROUPS.map((group) => ({
    ...group,
    types: group.types.filter(
      (type) =>
        !text ||
        `${AiWorkflowNodeTypeLabels[type]} ${type} ${getWorkflowNodeMeta(type).description}`
          .toLowerCase()
          .includes(text),
    ),
  })).filter((group) => group.types.length > 0);
}); // 按关键字过滤后的分组；没有匹配节点的分组不展示

/** 开始拖拽：记录节点类型 */
function handleDragStart(event: DragEvent, type: string) {
  event.dataTransfer?.setData(WORKFLOW_NODE_DRAG_DATA_TYPE, type);
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy';
  }
}
</script>

<template>
  <div
    class="border-border bg-card flex w-[292px] flex-col overflow-hidden rounded-lg border shadow-md"
    data-testid="workflow-node-palette"
  >
    <div class="px-3 pt-3">
      <div class="mb-2 flex items-center justify-between">
        <span class="text-sm font-semibold">{{ title || '节点库' }}</span>
        <span class="text-muted-foreground flex items-center gap-2 text-xs">
          {{ WORKFLOW_ADDABLE_NODE_TYPES.length }} 个节点
          <Button
            type="text"
            size="small"
            aria-label="关闭节点库"
            @click="emit('close')"
          >
            <IconifyIcon icon="ep:close" />
          </Button>
        </span>
      </div>
      <Input
        v-model:value="keyword"
        placeholder="搜索节点"
        allow-clear
        data-testid="workflow-node-palette-search"
      >
        <template #prefix>
          <IconifyIcon icon="ep:search" />
        </template>
      </Input>
      <div
        v-if="loopId"
        class="text-primary mt-2 text-xs leading-[18px]"
        data-testid="workflow-node-palette-loop-hint"
      >
        添加到循环 {{ loopId }} 内
      </div>
    </div>

    <div class="mt-2 max-h-[420px] overflow-y-auto px-3 pb-1">
      <div v-for="group in visibleGroups" :key="group.key" class="mb-2.5">
        <div
          class="text-muted-foreground mb-1.5 flex items-center gap-1.5 text-xs"
        >
          <span
            class="inline-block size-1.5 rounded-full"
            :style="{ backgroundColor: group.color }"
          ></span>
          {{ group.label }}
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <Tooltip
            v-for="type in group.types"
            :key="type"
            :title="getWorkflowNodeMeta(type).description"
            placement="right"
            :mouse-enter-delay="0.4"
          >
            <!-- 原生按钮：支持 Tab 聚焦，Enter、Space 添加 -->
            <button
              type="button"
              class="border-border bg-background hover:border-primary focus-visible:outline-primary flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-left text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
              data-testid="workflow-node-palette-item"
              :data-node-type="type"
              :disabled="disabledTypes?.includes(type)"
              :draggable="!disabledTypes?.includes(type)"
              @click="emit('add', type)"
              @dragstart="handleDragStart($event, type)"
            >
              <span
                class="flex size-[22px] shrink-0 items-center justify-center rounded text-white"
                :style="{ backgroundColor: getWorkflowNodeMeta(type).color }"
              >
                <IconifyIcon
                  :icon="getWorkflowNodeMeta(type).icon"
                  class="size-3.5"
                />
              </span>
              <span class="truncate">{{ AiWorkflowNodeTypeLabels[type] }}</span>
            </button>
          </Tooltip>
        </div>
      </div>
      <div
        v-if="visibleGroups.length === 0"
        class="text-muted-foreground py-6 text-center text-[13px]"
      >
        没有匹配的节点
      </div>
    </div>

    <div class="border-border text-muted-foreground border-t px-3 py-2 text-xs">
      点击或拖拽到画布 · 支持从连接点「+」插入
    </div>
  </div>
</template>

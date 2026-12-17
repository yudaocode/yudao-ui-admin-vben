<!-- AI 工作流：画布左侧的浮动工具栏。添加节点、定位、适应画布、锁定、撤销、重做、自动排版、全屏 -->
<script lang="ts" setup>
import type { WorkflowToolbarAction } from '#/views/ai1/workflow/utils';

import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Tooltip } from 'ant-design-vue';

defineOptions({ name: 'AiWorkflowToolbar' });

const props = defineProps<{
  canRedo?: boolean;
  canUndo?: boolean;
  fullscreen?: boolean; // 是否全屏
  libraryOpen?: boolean; // 节点库是否打开
  locked?: boolean; // 画布是否锁定
}>();

const emit = defineEmits<{
  action: [key: WorkflowToolbarAction];
}>();

const items = computed<
  {
    active?: boolean;
    disabled?: boolean;
    divided?: boolean;
    icon: string;
    key: WorkflowToolbarAction;
    label: string;
  }[]
>(() => [
  {
    key: 'library',
    label: '添加节点',
    icon: 'ep:plus',
    active: props.libraryOpen,
    disabled: props.locked,
  },
  {
    key: 'locate',
    label: '定位到选中的节点（没有选中时定位到开始节点）',
    icon: 'ep:aim',
    divided: true,
  },
  { key: 'fit', label: '适应画布', icon: 'ep:scale-to-original' },
  {
    key: 'lock',
    label: props.locked ? '解除锁定' : '锁定画布（不能拖动、连线、删除）',
    icon: props.locked ? 'ep:lock' : 'ep:unlock',
    active: props.locked,
  },
  {
    key: 'undo',
    label: '撤销（Ctrl / ⌘ + Z）',
    icon: 'ep:refresh-left',
    disabled: !props.canUndo || props.locked,
    divided: true,
  },
  {
    key: 'redo',
    label: '重做（Ctrl / ⌘ + Shift + Z）',
    icon: 'ep:refresh-right',
    disabled: !props.canRedo || props.locked,
  },
  {
    key: 'layout',
    label: '自动排版',
    icon: 'ep:grid',
    disabled: props.locked,
  },
  {
    key: 'fullscreen',
    label: props.fullscreen ? '退出全屏' : '全屏',
    icon: props.fullscreen ? 'ep:close-bold' : 'ep:full-screen',
    active: props.fullscreen,
    divided: true,
  },
]); // 工具栏按钮：锁定后不能添加节点、撤销、重做、排版
</script>

<template>
  <div
    class="border-border bg-card flex flex-col gap-0.5 rounded-lg border p-1 shadow-md"
    data-testid="workflow-toolbar"
  >
    <template v-for="item in items" :key="item.key">
      <div v-if="item.divided" class="border-border mx-1 my-0.5 border-t"></div>
      <Tooltip :title="item.label" placement="right" :mouse-enter-delay="0.3">
        <!-- 原生按钮：支持 Tab 聚焦，Enter、Space 触发 -->
        <button
          type="button"
          class="hover:bg-accent focus-visible:outline-primary flex size-8 cursor-pointer items-center justify-center rounded-md border-none bg-transparent focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40"
          :class="{ '!bg-primary/10 !text-primary': item.active }"
          :aria-label="item.label"
          :aria-pressed="item.active"
          :disabled="item.disabled"
          :data-testid="`workflow-toolbar-${item.key}`"
          @click="emit('action', item.key)"
        >
          <IconifyIcon :icon="item.icon" class="size-4" />
        </button>
      </Tooltip>
    </template>
  </div>
</template>

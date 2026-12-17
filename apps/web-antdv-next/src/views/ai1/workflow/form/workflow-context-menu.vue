<!-- AI 工作流：画布右键菜单。位置相对画布容器；点击菜单外、按 Esc 关闭 -->
<script lang="ts" setup>
import type { WorkflowContextMenuItem } from '#/views/ai1/workflow/utils';

import { ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { onClickOutside, useEventListener } from '@vueuse/core';

defineOptions({ name: 'AiWorkflowContextMenu' });

defineProps<{
  items: WorkflowContextMenuItem[];
  x: number; // 相对画布容器的横坐标
  y: number; // 相对画布容器的纵坐标
}>();

const emit = defineEmits<{
  close: [];
  select: [key: string];
}>();

const menuRef = ref<HTMLElement>();

onClickOutside(menuRef, () => emit('close'));
useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    emit('close');
  }
});
</script>

<template>
  <div
    ref="menuRef"
    class="border-border bg-card absolute z-30 min-w-[148px] rounded-md border py-1 shadow-md"
    :style="{ left: `${x}px`, top: `${y}px` }"
    role="menu"
    data-testid="workflow-context-menu"
    @contextmenu.prevent
  >
    <template v-for="item in items" :key="item.key">
      <div v-if="item.divided" class="border-border my-1 border-t"></div>
      <button
        type="button"
        role="menuitem"
        class="hover:bg-accent focus-visible:bg-accent flex w-full cursor-pointer items-center gap-2 border-none bg-transparent px-3 py-1.5 text-left text-[13px] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
        :class="item.danger ? 'text-destructive' : 'text-foreground'"
        :disabled="item.disabled"
        :data-testid="`workflow-context-menu-${item.key}`"
        @click="emit('select', item.key)"
      >
        <IconifyIcon :icon="item.icon" class="size-3.5" />
        <span>{{ item.label }}</span>
      </button>
    </template>
  </div>
</template>

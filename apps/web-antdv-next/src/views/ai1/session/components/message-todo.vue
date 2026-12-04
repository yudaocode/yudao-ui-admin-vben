<script lang="ts" setup>
import type { AiSessionMessageApi } from '#/api/ai1/session/message';

import { computed } from 'vue';

import { AiSessionMessageTodoStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

/** AI 会话消息的计划进度：展示本条回复里最新一份 todo_write 清单 */
defineOptions({ name: 'AiSessionMessageTodo' });

const props = defineProps<{
  todos: AiSessionMessageApi.SessionMessageTodo[]; // 计划清单
}>();

const completedCount = computed(
  () =>
    props.todos.filter(
      (todo) => todo.status === AiSessionMessageTodoStatusEnum.COMPLETED,
    ).length,
); // 已完成数

/** 状态图标 */
function getIcon(status: string) {
  switch (status) {
    case AiSessionMessageTodoStatusEnum.COMPLETED: {
      return 'lucide:circle-check';
    }
    case AiSessionMessageTodoStatusEnum.IN_PROGRESS: {
      return 'lucide:loader-circle';
    }
    default: {
      return 'lucide:circle';
    }
  }
}

/** 状态文字样式 */
function getTextClass(status: string) {
  switch (status) {
    case AiSessionMessageTodoStatusEnum.COMPLETED: {
      return 'text-muted-foreground/70 line-through';
    }
    case AiSessionMessageTodoStatusEnum.IN_PROGRESS: {
      return 'text-primary';
    }
    default: {
      return 'text-foreground/80';
    }
  }
}
</script>

<template>
  <div class="my-1.5 rounded-lg border border-border bg-accent/40 px-3.5 py-2.5">
    <div class="mb-1.5 flex items-center text-[13px] text-muted-foreground">
      <IconifyIcon icon="lucide:list-checks" class="mr-1 size-3.5" />
      计划
      <span class="ml-1.5">{{ completedCount }}/{{ todos.length }}</span>
    </div>
    <ul class="m-0 list-none p-0">
      <li
        v-for="(todo, index) in todos"
        :key="index"
        class="flex items-start gap-1.5 py-0.5 text-[13px] leading-[1.7]"
        :class="getTextClass(todo.status)"
      >
        <IconifyIcon
          :icon="getIcon(todo.status)"
          class="mt-1 size-3.5 flex-shrink-0"
          :class="{
            'animate-spin':
              todo.status === AiSessionMessageTodoStatusEnum.IN_PROGRESS,
          }"
        />
        <span>
          {{
            todo.status === AiSessionMessageTodoStatusEnum.IN_PROGRESS &&
            todo.activeForm
              ? todo.activeForm
              : todo.content
          }}
        </span>
      </li>
    </ul>
  </div>
</template>

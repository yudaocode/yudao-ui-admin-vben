<!-- AI Agent 编排台的资源卡片：标题、已选数量、开关，卡片内容由默认插槽给出 -->
<script lang="ts" setup>
import { IconifyIcon } from '@vben/icons';

import { Switch, Tag } from 'ant-design-vue';

/** AI Agent 编排台的资源卡片 */
defineOptions({ name: 'AiAgentResourceCard' });

withDefaults(
  defineProps<{
    count?: number; // 已选数量，为 0 或为空时不展示
    description: string; // 说明
    icon: string; // 图标
    switchable?: boolean; // 是否带开关
    title: string; // 标题
  }>(),
  {
    count: undefined,
    switchable: true,
  },
);

const enabled = defineModel<boolean>('enabled'); // 是否启用
</script>

<template>
  <div class="rounded-lg border border-border p-3">
    <div class="mb-1.5 flex items-center gap-2">
      <IconifyIcon :icon="icon" class="shrink-0 text-primary" />
      <span class="truncate font-bold">{{ title }}</span>
      <Tag v-if="count" class="m-0 rounded-full">{{ count }}</Tag>
      <div class="flex-1"></div>
      <Switch
        v-if="switchable"
        v-model:checked="enabled"
        size="small"
        :aria-label="`启用${title}`"
      />
    </div>
    <div class="mb-2 text-xs text-muted-foreground">{{ description }}</div>
    <slot></slot>
  </div>
</template>

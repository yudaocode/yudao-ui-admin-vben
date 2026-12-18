<!-- AI 市场卡片：Agent、Skill、MCP、知识库市场共用；各区块固定高度，名称、简介长短不同时卡片仍等高 -->
<script lang="ts" setup>
import { IconifyIcon } from '@vben/icons';

import { Avatar, Card } from 'antdv-next';

defineOptions({ name: 'AiMarketCard' });

defineProps<{
  avatar?: string; // 头像：Agent 用户上传的头像
  description?: string; // 简介
  icon: string; // 图标：没有头像或头像加载失败时展示
  title?: string; // 名称
}>();
</script>

<template>
  <Card hoverable class="h-full" :styles="{ body: { padding: '16px' } }">
    <!-- 图标 + 名称 + 次要信息 -->
    <div class="flex items-center gap-3">
      <Avatar
        :size="40"
        shape="square"
        :src="avatar || undefined"
        class="flex-shrink-0 !bg-primary/10 !text-primary"
      >
        <template #icon>
          <IconifyIcon
            :icon="icon"
            class="inline-block size-5 align-[-0.125em]"
          />
        </template>
      </Avatar>
      <div class="min-w-0 flex-1">
        <div
          class="truncate text-[15px] font-semibold leading-[22px]"
          :title="title"
        >
          {{ title }}
        </div>
        <div
          class="mt-0.5 flex h-5 items-center gap-2 overflow-hidden whitespace-nowrap text-xs text-muted-foreground"
        >
          <slot name="meta"></slot>
        </div>
      </div>
    </div>
    <!-- 简介：固定两行，超出省略 -->
    <div
      class="mt-3 line-clamp-2 h-10 break-all text-[13px] leading-5"
      :class="description ? 'text-foreground/80' : 'text-muted-foreground/60'"
      :title="description"
    >
      {{ description || '暂无描述' }}
    </div>
    <!-- 操作 -->
    <div
      class="mt-3 flex items-center justify-end border-t border-border pt-2.5"
    >
      <slot name="actions"></slot>
    </div>
  </Card>
</template>

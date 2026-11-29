<script lang="ts" setup>
import type { AiAgentApi } from '#/api/ai1/agent';
import type { AiSessionApi } from '#/api/ai1/session';

import { IconifyIcon } from '@vben/icons';

import { Avatar, Button, Empty, Spin } from 'antdv-next';

import {
  formatAgentAvatarText,
  formatHomeRecentTime,
} from '#/views/ai1/utils/format';

import { getAvatarStyle } from '../utils';

/** AI 首页：从常用 Agent 新建会话 */
defineOptions({ name: 'AiHomeAgentList' });

const props = defineProps<{
  agents: AiAgentApi.Agent[]; // 常用 Agent
  lastSession?: AiSessionApi.Session; // 最后一条会话
  loading: boolean; // Agent 的加载中
}>();

const emit = defineEmits<{
  new: []; // 新建会话：不指定 Agent
  openAgent: [agentId: number]; // 从 Agent 新建会话
}>();

/** 是否为上次会话使用的 Agent：常用排序以最近会话优先，只可能是第一个 */
function isLastAgent(agent: AiAgentApi.Agent, index: number) {
  return (
    index === 0 &&
    !!props.lastSession &&
    agent.id === props.lastSession.agentId
  );
}
</script>

<template>
  <!-- 从 Agent 新建：常用 Agent，选择后进入该 Agent 的新会话 -->
  <div class="ai-home-card ai-home-panel">
    <div class="mb-3 flex items-center">
      <span class="text-[15px] font-semibold text-foreground">
        从 Agent 新建
      </span>
      <span
        class="ml-3 hidden min-w-0 truncate text-xs text-muted-foreground sm:inline"
      >
        选择后开始新会话
      </span>
      <Button
        type="link"
        size="small"
        class="ml-auto flex shrink-0 items-center !px-0"
        @click="emit('new')"
      >
        <IconifyIcon icon="lucide:plus" class="mr-0.5 size-3.5" />
        新建会话
      </Button>
    </div>
    <Spin :spinning="loading">
      <div class="min-h-[80px]">
        <div v-if="agents.length > 0" class="ai-home-agent-grid grid gap-3">
          <div
            v-for="(agent, index) in agents"
            :key="agent.id"
            class="flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-3.5 transition-colors"
            :class="
              isLastAgent(agent, index)
                ? 'border-primary/40 bg-primary/5'
                : 'border-border bg-card hover:border-primary/40 hover:bg-primary/5'
            "
            @click="emit('openAgent', agent.id!)"
          >
            <Avatar
              :size="36"
              :src="agent.avatar || undefined"
              :style="getAvatarStyle(agent.id, agent.avatar)"
              class="shrink-0 !text-[15px] font-semibold"
            >
              {{ formatAgentAvatarText(agent.name) }}
            </Avatar>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-medium text-foreground">
                {{ agent.name }}
              </div>
              <div
                v-if="isLastAgent(agent, index)"
                class="mt-1 truncate text-xs text-primary"
              >
                上次使用 · {{ formatHomeRecentTime(lastSession?.updateTime) }}
              </div>
              <div v-else class="mt-1 truncate text-xs text-muted-foreground">
                {{ agent.description || '选择后开始新会话' }}
              </div>
            </div>
            <Button
              type="primary"
              size="small"
              ghost
              :aria-label="`从 ${agent.name} 新建会话`"
              class="flex shrink-0 items-center"
              @click.stop="emit('openAgent', agent.id!)"
            >
              <IconifyIcon icon="lucide:plus" class="mr-0.5 size-3" />
              新建
            </Button>
          </div>
        </div>
        <Empty
          v-else-if="!loading"
          :styles="{ image: { height: '48px' } }"
          description="暂无可用的 Agent，可以去 Agent 市场看看，或创建自己的 Agent"
          class="!my-6"
        />
      </div>
    </Spin>
  </div>
</template>

<style scoped>
/* 列数按所在栏的实际宽度：较窄时 1 列，足够宽才 2 列，最多 2 列 */
.ai-home-agent-grid {
  grid-template-columns: minmax(0, 1fr);
}

@container (width >= 520px) {
  .ai-home-agent-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

<script lang="ts" setup>
import type { AiSessionApi } from '#/api/ai1/session';

import { IconifyIcon } from '@vben/icons';

import { ElAvatar, ElButton, ElEmpty, ElTag } from 'element-plus';

import {
  formatAgentAvatarText,
  formatHomeRecentTime,
} from '#/views/ai1/utils/format';

import { getAvatarStyle } from '../utils';

/** AI 首页：继续会话 */
defineOptions({ name: 'AiHomeRecentList' });

defineProps<{
  loading: boolean; // 会话的加载中
  sessions: AiSessionApi.Session[]; // 最近会话
  total: number; // 我的会话总数
}>();

const emit = defineEmits<{
  more: []; // 全部会话
  new: []; // 新建会话
  openSession: [session: AiSessionApi.Session]; // 继续会话
}>();
</script>

<template>
  <!-- 继续会话：最近会话，最新一条高亮 -->
  <div class="ai-home-card ai-home-panel">
    <div class="mb-3 flex items-center">
      <span class="text-[15px] font-semibold text-foreground">继续会话</span>
      <span
        v-if="total > 0"
        class="ml-3 min-w-0 truncate text-xs text-muted-foreground"
      >
        {{
          total > sessions.length
            ? `共 ${total} 个 · 显示最近 ${sessions.length} 个`
            : `共 ${total} 个`
        }}
      </span>
      <ElButton
        link
        type="primary"
        class="ml-auto shrink-0"
        @click="emit('more')"
      >
        全部会话
        <IconifyIcon icon="lucide:chevron-right" class="ml-0.5 size-3.5" />
      </ElButton>
    </div>
    <div v-loading="loading" class="min-h-[280px]">
      <template v-if="sessions.length > 0">
        <div
          v-for="(session, index) in sessions"
          :key="session.id"
          class="ai-home-session flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 transition-colors"
          :class="
            index === 0
              ? 'bg-primary/5 hover:bg-primary/10'
              : 'hover:bg-accent/60'
          "
          @click="emit('openSession', session)"
        >
          <!-- 第一组：头像与标题，优先可见 -->
          <div
            class="ai-home-session__main flex min-w-0 flex-1 items-center gap-3"
          >
            <ElAvatar
              :size="34"
              :src="session.agentAvatar || undefined"
              :style="getAvatarStyle(session.agentId, session.agentAvatar)"
              class="shrink-0 !text-sm font-semibold"
            >
              {{ formatAgentAvatarText(session.agentName) }}
            </ElAvatar>
            <div class="min-w-0 flex-1">
              <div class="flex min-w-0 items-center gap-2">
                <span
                  class="ai-home-session__title truncate text-sm font-medium text-foreground"
                >
                  {{ session.title }}
                </span>
                <ElTag
                  v-if="session.pinned"
                  type="warning"
                  size="small"
                  effect="plain"
                  class="shrink-0"
                >
                  置顶
                </ElTag>
              </div>
              <div class="mt-1 truncate text-xs text-muted-foreground">
                {{ session.agentName || '该 Agent 已不存在' }}
              </div>
            </div>
          </div>
          <!-- 第二组：时间、上次与继续；窄栏时换到独立一行 -->
          <div class="ai-home-session__meta flex shrink-0 items-center gap-2">
            <span class="text-[13px] text-muted-foreground">
              {{ formatHomeRecentTime(session.updateTime) }}
            </span>
            <ElTag v-if="index === 0" size="small" type="info">上次</ElTag>
            <!-- 最新一条用实心按钮，其余用描边按钮 -->
            <ElButton
              type="primary"
              size="small"
              :plain="index !== 0"
              :aria-label="`继续会话：${session.title}`"
              class="ai-home-session__action"
              @click.stop="emit('openSession', session)"
            >
              继续
            </ElButton>
          </div>
        </div>
      </template>
      <ElEmpty
        v-else-if="!loading"
        :image-size="72"
        description="还没有会话记录"
        class="!pt-7"
      >
        <ElButton type="primary" @click="emit('new')">新建会话</ElButton>
      </ElEmpty>
    </div>
  </div>
</template>

<style scoped>
/* 置顶标签不把标题挤没：标题至少保留几个字的宽度 */
.ai-home-session__title {
  min-width: 3em;
}

/* 栏宽不足（手机等）：时间、上次与继续换到第二行，并收窄行内边距与间距 */
@container (width < 440px) {
  .ai-home-session {
    flex-wrap: wrap;
    row-gap: 6px;
    padding: 8px;
  }

  .ai-home-session__main {
    flex-basis: 100%;
    gap: 8px;
  }

  .ai-home-session__meta {
    flex-basis: 100%;
    flex-wrap: wrap;
    row-gap: 4px;
  }

  .ai-home-session__action {
    margin-left: auto;
  }
}
</style>

<script lang="ts" setup>
import type { AiSessionApi } from '#/api/ai1/session';

import { computed, nextTick, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Button, Empty, Input, Spin, Tooltip } from 'ant-design-vue';
import dayjs from 'dayjs';

/** AI 会话列表：置顶、今天、昨天、7 天内、30 天内、更早月份分组，标题下标出所属 Agent */
defineOptions({ name: 'AiSessionList' });

const props = defineProps<{
  activeId?: number; // 当前选中的会话编号
  fullscreen: boolean; // 是否全屏
  loading: boolean; // 会话列表加载中
  sessionList: AiSessionApi.Session[]; // 会话列表（我的全部会话）
}>();

const emit = defineEmits<{
  create: []; // 新会话
  delete: [session: AiSessionApi.Session]; // 删除会话
  pin: [session: AiSessionApi.Session]; // 置顶、取消置顶
  rename: [session: AiSessionApi.Session, title: string]; // 修改会话标题
  select: [session: AiSessionApi.Session]; // 选中会话
  toggleFullscreen: []; // 切换全屏
}>();

// ==================== 分组 ====================

interface SessionGroup {
  key: string; // 分组标识
  label: string; // 分组名称
  list: AiSessionApi.Session[]; // 分组内的会话
}

/** 分组：置顶在最前，其余按创建时间的自然日划分，7 天与 30 天都含今天，每条会话只出现一次，更早的按年月倒序，空组隐藏 */
const groups = computed<SessionGroup[]>(() => {
  const today = dayjs().startOf('day');
  const pinned: AiSessionApi.Session[] = [];
  const todayList: AiSessionApi.Session[] = [];
  const yesterdayList: AiSessionApi.Session[] = [];
  const weekList: AiSessionApi.Session[] = [];
  const monthList: AiSessionApi.Session[] = [];
  const monthMap = new Map<string, AiSessionApi.Session[]>();
  // 按最近活跃倒序
  const sorted = [...props.sessionList].sort(
    (a, b) =>
      dayjs(b.updateTime || b.createTime).valueOf() -
      dayjs(a.updateTime || a.createTime).valueOf(),
  );
  for (const item of sorted) {
    if (item.pinned) {
      pinned.push(item);
      continue;
    }
    const day = dayjs(item.createTime).startOf('day');
    const diff = today.diff(day, 'day');
    if (diff <= 0) {
      todayList.push(item);
    } else if (diff === 1) {
      yesterdayList.push(item);
    } else if (diff < 7) {
      weekList.push(item);
    } else if (diff < 30) {
      monthList.push(item);
    } else {
      const key = dayjs(item.createTime).format('YYYY 年 M 月');
      monthMap.set(key, [...(monthMap.get(key) || []), item]);
    }
  }
  const result: SessionGroup[] = [
    { key: 'pinned', label: '置顶', list: pinned },
    { key: 'today', label: '今天', list: todayList },
    { key: 'yesterday', label: '昨天', list: yesterdayList },
    { key: 'week', label: '7 天内', list: weekList },
    { key: 'month', label: '30 天内', list: monthList },
    ...[...monthMap.entries()].map(([label, list]) => ({
      key: label,
      label,
      list,
    })),
  ];
  return result.filter((group) => group.list.length > 0);
});

// ==================== 标题编辑 ====================

const editingId = ref<number>(); // 正在编辑标题的会话编号
const editingTitle = ref(''); // 编辑中的标题
const titleInputRef = ref(); // 标题输入框 Ref

/** 记录标题输入框 */
function setTitleInputRef(el: any) {
  titleInputRef.value = el;
}

/** 编辑标题 */
async function startEditTitle(session: AiSessionApi.Session) {
  editingId.value = session.id;
  editingTitle.value = session.title;
  await nextTick();
  titleInputRef.value?.focus();
}

/** 保存标题 */
function saveTitle(session: AiSessionApi.Session) {
  if (editingId.value !== session.id) {
    return;
  }
  const title = editingTitle.value.trim();
  cancelEditTitle();
  if (!title || title === session.title) {
    return;
  }
  emit('rename', session, title);
}

/** 取消标题编辑 */
function cancelEditTitle() {
  editingId.value = undefined;
  editingTitle.value = '';
}
</script>

<template>
  <aside
    class="flex h-full w-[240px] flex-shrink-0 flex-col overflow-hidden border-r border-border bg-background"
  >
    <!-- 新会话 -->
    <div class="px-3 pb-2 pt-3">
      <Button
        type="primary"
        ghost
        block
        class="flex items-center justify-center"
        @click="emit('create')"
      >
        <IconifyIcon icon="lucide:plus" class="mr-1 size-4" /> 新会话
      </Button>
    </div>

    <!-- 会话列表 -->
    <Spin :spinning="loading" wrapper-class-name="session-list-spin">
      <div class="h-full overflow-y-auto px-2 pb-2">
        <div v-for="group in groups" :key="group.key">
          <div
            class="px-2 pb-1 pt-3 text-xs font-medium text-muted-foreground"
          >
            {{ group.label }}
          </div>
          <div
            v-for="item in group.list"
            :key="item.id"
            class="group mb-0.5 flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5"
            :class="
              item.id === activeId
                ? 'bg-primary/10 text-primary'
                : 'text-foreground hover:bg-accent'
            "
            tabindex="0"
            :aria-current="item.id === activeId ? 'true' : undefined"
            @click="emit('select', item)"
            @keydown.enter.self="emit('select', item)"
          >
            <!-- 编辑标题 -->
            <Input
              v-if="editingId === item.id"
              :ref="setTitleInputRef"
              v-model:value="editingTitle"
              size="small"
              :maxlength="50"
              class="flex-1"
              @click.stop
              @keyup.enter="saveTitle(item)"
              @keyup.esc="cancelEditTitle"
              @blur="saveTitle(item)"
            />
            <template v-else>
              <div class="min-w-0 flex-1">
                <div class="truncate text-[13px]" :title="item.title">
                  {{ item.title }}
                </div>
                <div
                  class="truncate text-[11px] leading-[1.5] text-muted-foreground"
                  :title="item.agentName"
                >
                  {{ item.agentName }}
                </div>
              </div>
              <button
                type="button"
                class="session-item-action"
                :class="item.pinned ? 'text-warning' : 'is-hover-only'"
                :title="item.pinned ? '取消置顶' : '置顶'"
                :aria-label="item.pinned ? '取消置顶' : '置顶'"
                @click.stop="emit('pin', item)"
              >
                <IconifyIcon
                  :icon="item.pinned ? 'ant-design:star-filled' : 'lucide:star'"
                  class="size-3.5"
                />
              </button>
              <button
                type="button"
                class="session-item-action is-hover-only"
                title="重命名"
                aria-label="重命名"
                @click.stop="startEditTitle(item)"
              >
                <IconifyIcon icon="lucide:pencil" class="size-3.5" />
              </button>
              <button
                type="button"
                class="session-item-action is-hover-only is-danger"
                title="删除"
                aria-label="删除"
                @click.stop="emit('delete', item)"
              >
                <IconifyIcon icon="lucide:trash-2" class="size-3.5" />
              </button>
            </template>
          </div>
        </div>
        <Empty
          v-if="!loading && sessionList.length === 0"
          description="暂无会话"
          :image="Empty.PRESENTED_IMAGE_SIMPLE"
        />
      </div>
    </Spin>

    <!-- 底部：全屏切换 -->
    <div class="flex items-center justify-end px-3 py-2">
      <Tooltip :title="fullscreen ? '退出全屏' : '全屏'" placement="top">
        <Button
          type="text"
          shape="circle"
          size="small"
          class="flex items-center justify-center"
          :aria-label="fullscreen ? '退出全屏' : '全屏'"
          @click="emit('toggleFullscreen')"
        >
          <IconifyIcon
            :icon="fullscreen ? 'lucide:minimize' : 'lucide:maximize'"
            class="size-4"
          />
        </Button>
      </Tooltip>
    </div>
  </aside>
</template>

<style scoped>
/* 会话列表的加载容器：占满中间区域 */
.session-list-spin {
  flex: 1;
  min-height: 0;
}

.session-list-spin :deep(.ant-spin-container) {
  height: 100%;
}

/* 列表项动作：悬停或键盘聚焦时才显示 */
.session-item-action {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 4px;
}

.session-item-action.text-warning {
  color: hsl(var(--warning));
}

.session-item-action:hover {
  color: hsl(var(--primary));
  background: hsl(var(--accent-hover, var(--accent)));
}

.session-item-action.is-danger:hover {
  color: hsl(var(--destructive));
}

.session-item-action:focus-visible {
  outline: 2px solid hsl(var(--primary) / 50%);
}

.session-item-action.is-hover-only {
  display: none;
}

.group:hover .session-item-action.is-hover-only,
.group:focus-within .session-item-action.is-hover-only {
  display: inline-flex;
}
</style>

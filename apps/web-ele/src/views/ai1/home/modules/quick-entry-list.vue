<script lang="ts" setup>
import { computed, reactive } from 'vue';
import { useRouter } from 'vue-router';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElEmpty } from 'element-plus';

import { getAgentMyPage } from '#/api/ai1/agent';
import { getKnowledgeMyPage } from '#/api/ai1/knowledge';
import { getMcpMyPage } from '#/api/ai1/mcp';
import { getSkillMyPage } from '#/api/ai1/skill';

/** AI 首页：快捷入口与市场 */
defineOptions({ name: 'AiHomeQuickEntryList' });

const router = useRouter();

interface QuickEntry {
  key: string;
  title: string;
  icon: string;
  path: string;
  description?: string; // 固定描述；为空时展示「我的 x 个」
}

const CREATION_ORDER = [
  'write',
  'image',
  'music',
  'video',
  'mindmap',
  'ppt',
  'speech',
  'asr',
  'ocr',
  'drama',
];

const MARKET_ENTRIES = [
  { title: 'Agent 市场', path: '/ai1/agent/market' },
  { title: '技能市场', path: '/ai1/skill/market' },
  { title: 'MCP 市场', path: '/ai1/mcp/market' },
  { title: '知识库市场', path: '/ai1/knowledge/market' },
];

/** 路径是否可访问：已注册路由，且不是 404 或 403 兜底 */
function isAccessible(path: string) {
  const matched = router.resolve(path).matched;
  const last = matched[matched.length - 1];
  return (
    !!last &&
    last.name !== 'FallbackNotFound' &&
    !last.path.includes(':path') &&
    !last.meta?.menuVisibleWithForbidden
  );
}

/** AI 创作坊是目录节点，没有落地页：取第一个可访问的创作页面 */
function getCreationPath() {
  const paths = router
    .getRoutes()
    .filter(
      (item) =>
        item.path.startsWith('/ai1/creation/') &&
        !item.path.includes(':') &&
        !item.meta?.hidden &&
        !item.meta?.hideInMenu &&
        !item.meta?.menuVisibleWithForbidden &&
        item.children.length === 0,
    )
    .map((item) => item.path);
  const index = (path: string) => {
    const order = CREATION_ORDER.indexOf(path.split('/')[3] || '');
    return order === -1 ? CREATION_ORDER.length : order;
  };
  return paths.toSorted(
    (a, b) => index(a) - index(b) || a.length - b.length,
  )[0];
}

/** 快捷入口：只保留当前用户可访问的 */
const quickEntries = computed<QuickEntry[]>(() =>
  (
    [
      {
        key: 'agent',
        title: 'Agent 配置',
        icon: 'lucide:cpu',
        path: '/ai1/agent',
      },
      {
        key: 'skill',
        title: '技能配置',
        icon: 'lucide:wand-sparkles',
        path: '/ai1/skill',
      },
      {
        key: 'mcp',
        title: 'MCP 配置',
        icon: 'lucide:share-2',
        path: '/ai1/mcp',
      },
      {
        key: 'knowledge',
        title: 'AI 知识库',
        icon: 'lucide:book-open',
        path: '/ai1/knowledge',
      },
      {
        key: 'creation',
        title: 'AI 创作坊',
        icon: 'lucide:pen-line',
        path: getCreationPath() || '',
        description: '写作 · 绘图 · 音乐',
      },
      {
        key: 'workflow',
        title: 'AI 工作流',
        icon: 'lucide:workflow',
        path: '/ai1/workflow',
        description: '运行已启用的流程',
      },
    ] as QuickEntry[]
  ).filter((entry) => entry.path && isAccessible(entry.path)),
);

const resourceCounts = reactive<Record<string, number | undefined>>({}); // 我的资源数量，取自个人分页的 total

/** 入口描述：固定描述，或我的资源数量 */
function getEntryDescription(entry: QuickEntry) {
  if (entry.description) {
    return entry.description;
  }
  const count = resourceCounts[entry.key];
  return count === undefined ? '我的资源' : `我的 ${count} 个`;
}

/** 加载我的资源数量：各取个人分页的 total，互不影响；失败时不展示数量 */
function getResourceCounts() {
  const params = { pageNo: 1, pageSize: 1 };
  const loaders: Record<string, () => Promise<{ total: number }>> = {
    agent: () => getAgentMyPage(params),
    skill: () => getSkillMyPage(params),
    mcp: () => getMcpMyPage(params),
    knowledge: () => getKnowledgeMyPage(params),
  };
  quickEntries.value.forEach((entry) => {
    loaders[entry.key]?.()
      .then((data) => {
        resourceCounts[entry.key] = data?.total;
      })
      .catch(() => {
        resourceCounts[entry.key] = undefined;
      });
  });
}

defineExpose({ getResourceCounts });
</script>

<template>
  <!-- 快捷入口与市场：同一张卡，宽时左右并排，窄时上下堆叠 -->
  <div class="ai-home-card ai-home-quick mb-4 p-4 pt-5 md:p-6 md:pt-5">
    <div class="ai-home-quick__body">
      <!-- 快捷入口 -->
      <div class="min-w-0">
        <div class="mb-4 flex items-center">
          <span class="text-base font-semibold text-foreground">快捷入口</span>
          <span class="ml-2.5 min-w-0 truncate text-xs text-muted-foreground">
            常用配置与创作工具
          </span>
        </div>
        <!-- 列数按可用宽度自动排布，每个入口至少 140px，避免标题被截断 -->
        <div
          v-if="quickEntries.length > 0"
          class="ai-home-quick__entries grid gap-3"
        >
          <div
            v-for="entry in quickEntries"
            :key="entry.key"
            class="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-accent/20 p-2.5 transition-colors hover:border-primary/50"
            @click="router.push(entry.path)"
          >
            <div
              class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            >
              <IconifyIcon :icon="entry.icon" class="size-[17px]" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-medium text-foreground">
                {{ entry.title }}
              </div>
              <div class="mt-0.5 truncate text-xs text-muted-foreground">
                {{ getEntryDescription(entry) }}
              </div>
            </div>
          </div>
        </div>
        <ElEmpty
          v-else
          :image-size="48"
          description="暂无可访问的入口"
          class="!py-2"
        />
      </div>

      <!-- 市场：单独的 2×2 组 -->
      <div class="ai-home-quick__market">
        <div class="mb-4 flex items-center">
          <span class="text-base font-semibold text-foreground">市场</span>
          <span class="ml-2.5 min-w-0 truncate text-xs text-muted-foreground">
            发现公开资源
          </span>
        </div>
        <div class="ai-home-quick__markets grid gap-2">
          <ElButton
            v-for="market in MARKET_ENTRIES"
            :key="market.path"
            round
            size="small"
            class="!ml-0"
            @click="router.push(market.path)"
          >
            {{ market.title }}
          </ElButton>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 卡片自身作为容器：按卡片实际宽度决定入口列数与市场位置 */
.ai-home-quick {
  container-type: inline-size;
}

.ai-home-quick__entries {
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
}

.ai-home-quick__markets {
  grid-template-columns: repeat(2, max-content);
}

/* 默认上下堆叠：市场在入口下方，用分隔线隔开 */
.ai-home-quick__market {
  padding-top: 16px;
  margin-top: 16px;
  border-top: 1px solid hsl(var(--border));
}

/* 足够宽时左右并排：入口在左，市场在右并用竖线隔开 */
@container (width >= 720px) {
  .ai-home-quick__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .ai-home-quick__market {
    padding-top: 0;
    padding-left: 16px;
    margin-top: 0;
    margin-left: 16px;
    border-top: none;
    border-left: 1px solid hsl(var(--border));
  }
}
</style>

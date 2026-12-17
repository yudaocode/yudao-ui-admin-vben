<!-- AI Agent 编排台的能力预览：只读，按表单当前的值展示 Agent 与模型、挂载资源、其他能力的关系，未启用的不展示 -->
<script lang="ts" setup>
import type { AiAgentSaveReqVO } from '#/api/ai1/agent';

import { computed, nextTick, onMounted, ref, watch } from 'vue';

import { AiModelTypeEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { Background } from '@vue-flow/background';
import {
  Handle,
  MarkerType,
  Position,
  useVueFlow,
  VueFlow,
} from '@vue-flow/core';
import { Avatar, Spin, Tag } from 'ant-design-vue';

import { getSimpleAgentList } from '#/api/ai1/agent';
import { getSimpleHookList } from '#/api/ai1/hook';
import { getSimpleKnowledgeList } from '#/api/ai1/knowledge';
import { getSimpleMcpList } from '#/api/ai1/mcp';
import { getSimpleModelList } from '#/api/ai1/model';
import { getSimpleSensitiveWordConfigList } from '#/api/ai1/safety';
import { getUsableSandboxConfigSimpleList } from '#/api/ai1/sandbox';
import { getSimpleSkillList } from '#/api/ai1/skill';
import { getSimpleToolList } from '#/api/ai1/tool';
import { getSimpleWorkflowList } from '#/api/ai1/workflow';

import '@vue-flow/core/dist/style.css';
import '@vue-flow/core/dist/theme-default.css';

/** AI Agent 编排台的能力预览 */
defineOptions({ name: 'AiAgentArchitecture' });

const props = defineProps<{ agent: Partial<AiAgentSaveReqVO> }>();

/** 架构图的资源节点 */
interface ResourceNode {
  key: string;
  side: 'left' | 'right'; // left 指向 Agent（模型、沙箱、Hook、敏感词），right 由 Agent 指向（挂载的资源与能力）
  title: string;
  icon: string;
  names: string[];
}

const FLOW_ID = 'ai-agent-architecture'; // 独立的 flow id，避免与其他画布共享状态
const NAME_LIMIT = 4; // 一个节点最多列出的名称数量
const ROW_HEIGHT = 110; // 同一列里节点的纵向间距
const { fitView } = useVueFlow(FLOW_ID);

const loading = ref(false); // 名称的加载中
const nameMaps = ref<Record<string, Map<number, string>>>({}); // 各类资源的编号 → 名称，加载失败的类别按编号展示

/** 编号 → 名称；名称没有加载到时展示编号 */
function toNames(kind: string, ids?: (number | undefined)[]) {
  return (ids ?? [])
    .filter((id): id is number => !!id)
    .map((id) => nameMaps.value[kind]?.get(id) ?? `#${id}`);
}

const resources = computed<ResourceNode[]>(() => {
  const agent = props.agent;
  const list: ResourceNode[] = [];
  const add = (
    key: string,
    side: ResourceNode['side'],
    title: string,
    icon: string,
    names: string[],
  ) => {
    if (names.length > 0) {
      list.push({ key, side, title, icon, names });
    }
  };
  add('model', 'left', '模型', 'lucide:cpu', toNames('model', [agent.modelId]));
  add(
    'sandbox',
    'left',
    '代码沙箱',
    'lucide:box',
    toNames('sandbox', [agent.sandboxConfigId]),
  );
  add('hook', 'left', 'Hook', 'lucide:plug', toNames('hook', agent.hookIds));
  if (agent.sensitiveFilterEnabled) {
    add(
      'sensitive',
      'left',
      '敏感词过滤',
      'lucide:shield-alert',
      toNames('sensitive', [agent.sensitiveWordConfigId]),
    );
  }
  if (agent.toolEnabled) {
    add(
      'tool',
      'right',
      '工具',
      'lucide:wrench',
      toNames('tool', agent.toolIds),
    );
  }
  if (agent.workflowEnabled) {
    add(
      'workflow',
      'right',
      '工作流',
      'lucide:workflow',
      toNames('workflow', agent.workflowIds),
    );
  }
  if (agent.mcpEnabled) {
    add('mcp', 'right', 'MCP', 'lucide:link', toNames('mcp', agent.mcpIds));
  }
  if (agent.knowledgeEnabled) {
    add(
      'knowledge',
      'right',
      '知识库',
      'lucide:book-open',
      toNames('knowledge', agent.knowledgeBaseIds),
    );
  }
  if (agent.skillEnabled) {
    add(
      'skill',
      'right',
      'Skill',
      'lucide:wand-sparkles',
      toNames('skill', agent.skillIds),
    );
  }
  if (agent.subAgentEnabled) {
    add(
      'subAgent',
      'right',
      '子 Agent',
      'lucide:bot',
      toNames('agent', agent.subAgentIds),
    );
  }
  if (agent.webSearchEnabled) {
    add('webSearch', 'right', '联网搜索', 'lucide:globe', ['已开启']);
  }
  if (agent.memoryEnabled) {
    add('memory', 'right', '长期记忆', 'lucide:brain', ['已开启']);
  }
  if (agent.taskEnabled) {
    add('task', 'right', '任务', 'lucide:list-todo', ['todo_write']);
  }
  if (agent.askQuestionEnabled) {
    add(
      'askQuestion',
      'right',
      '向用户提问',
      'lucide:message-circle-question',
      ['ask_question'],
    );
  }
  return list;
}); // 资源节点：只包含已启用并且有内容的

const nodes = computed(() => {
  const left = resources.value.filter((item) => item.side === 'left');
  const right = resources.value.filter((item) => item.side === 'right');
  const column = (items: ResourceNode[], x: number) =>
    items.map((item, index) => ({
      id: item.key,
      type: 'resource',
      position: { x, y: (index - (items.length - 1) / 2) * ROW_HEIGHT },
      data: item,
    }));
  return [
    {
      id: 'agent',
      type: 'agent',
      position: { x: 0, y: 0 },
      data: {
        title: props.agent.name || '未命名 Agent',
        subtitle: `v${props.agent.version || '1.0.0'}${
          props.agent.maxIterations === undefined ||
          props.agent.maxIterations === null
            ? ''
            : ` · 最多 ${props.agent.maxIterations} 轮`
        }`,
        avatar: props.agent.avatar,
      },
    },
    ...column(left, -250),
    ...column(right, 260),
  ];
}); // 节点：Agent 居中，两侧各一列，按列内数量垂直居中

const edges = computed(() =>
  resources.value.map((item) => ({
    id: `edge-${item.key}`,
    source: item.side === 'left' ? item.key : 'agent',
    target: item.side === 'left' ? 'agent' : item.key,
    markerEnd: MarkerType.ArrowClosed,
  })),
); // 连线：左侧指向 Agent，Agent 指向右侧

/** 适应画布 */
function fit() {
  fitView({ padding: 0.08, maxZoom: 1 });
}

/** 加载各类资源的名称：互不影响，失败的类别按编号展示 */
async function loadNames() {
  loading.value = true;
  try {
    const loaders: Record<
      string,
      () => Promise<{ id?: number; name?: string }[]>
    > = {
      model: () => getSimpleModelList(AiModelTypeEnum.CHAT),
      tool: () => getSimpleToolList(),
      workflow: () => getSimpleWorkflowList(),
      mcp: () => getSimpleMcpList(),
      knowledge: () => getSimpleKnowledgeList(),
      skill: () => getSimpleSkillList(),
      agent: () => getSimpleAgentList(),
      sandbox: () => getUsableSandboxConfigSimpleList(),
      hook: () => getSimpleHookList(),
      sensitive: () => getSimpleSensitiveWordConfigList(),
    };
    const kinds = Object.keys(loaders);
    const results = await Promise.allSettled(
      kinds.map((kind) => loaders[kind]!()),
    );
    const maps: Record<string, Map<number, string>> = {};
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        maps[kinds[index]!] = new Map(
          result.value.map((item) => [item.id!, item.name ?? '']),
        );
      }
    });
    nameMaps.value = maps;
  } finally {
    loading.value = false;
  }
}

watch(
  () => resources.value.length,
  async () => {
    await nextTick();
    fit();
  },
);

/** 初始化 */
onMounted(loadNames);

/** 页签切回来时重新适应画布 */
defineExpose({ fit });
</script>

<template>
  <Spin :spinning="loading">
    <div class="h-[560px]">
      <VueFlow
        :id="FLOW_ID"
        :nodes="nodes"
        :edges="edges"
        :min-zoom="0.3"
        :max-zoom="1.5"
        :nodes-connectable="false"
        :elements-selectable="false"
        :delete-key-code="null"
        @nodes-initialized="fit"
      >
        <Background :gap="22" :size="1" />
        <template #node-agent="{ data }">
          <div
            class="flex w-[190px] items-center gap-2.5 rounded-lg border-2 border-primary bg-card px-3 py-2.5"
          >
            <Handle type="target" :position="Position.Left" />
            <Avatar :size="36" :src="data.avatar || undefined" class="shrink-0">
              <template #icon>
                <IconifyIcon icon="lucide:cpu" class="inline-block" />
              </template>
            </Avatar>
            <div class="min-w-0">
              <div class="truncate font-bold">{{ data.title }}</div>
              <div class="truncate text-xs text-muted-foreground">
                {{ data.subtitle }}
              </div>
            </div>
            <Handle type="source" :position="Position.Right" />
          </div>
        </template>
        <template #node-resource="{ data }">
          <div
            class="w-[180px] rounded-md border border-border bg-card px-2.5 py-2"
          >
            <Handle
              v-if="data.side === 'right'"
              type="target"
              :position="Position.Left"
            />
            <div class="flex items-center gap-1.5">
              <IconifyIcon :icon="data.icon" class="shrink-0 text-primary" />
              <span class="text-[13px] font-bold">{{ data.title }}</span>
              <Tag v-if="data.names.length > 1" class="m-0 rounded-full">
                {{ data.names.length }}
              </Tag>
            </div>
            <div
              v-for="(name, index) in data.names.slice(0, NAME_LIMIT)"
              :key="index"
              class="truncate text-xs text-muted-foreground"
              :title="name"
            >
              {{ name }}
            </div>
            <div
              v-if="data.names.length > NAME_LIMIT"
              class="text-xs text-muted-foreground"
            >
              等 {{ data.names.length }} 项
            </div>
            <Handle
              v-if="data.side === 'left'"
              type="source"
              :position="Position.Right"
            />
          </div>
        </template>
      </VueFlow>
    </div>
  </Spin>
</template>

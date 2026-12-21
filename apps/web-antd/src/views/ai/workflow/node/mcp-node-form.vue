<!-- AI 工作流：MCP 调用节点配置。直接调用 MCP 服务的一个工具，不经过模型 -->
<script lang="ts" setup>
import type { AiMcpRespVO } from '#/api/ai/mcp';
import type { WorkflowNameValue } from '#/views/ai/workflow/utils';

import { computed, onMounted, ref } from 'vue';

import { AiWorkflowNodeTypeEnum } from '@vben/constants';

import { Form, InputNumber, Select } from 'ant-design-vue';

import { getSimpleMcpList } from '#/api/ai/mcp';
import {
  getWorkflowSchemaArguments,
  WORKFLOW_TOOL_TIMEOUTS,
} from '#/views/ai/workflow/utils';

import NameValueList from './name-value-list.vue';
import NodeReferenceTags from './node-reference-tags.vue';
import SchemaArgumentHint from './schema-argument-hint.vue';

defineOptions({ name: 'AiWorkflowMcpNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const emit = defineEmits<{
  resourceName: [id: number, name: string]; // 选择了 MCP 服务：用于画布的节点摘要
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const timeout = WORKFLOW_TOOL_TIMEOUTS[AiWorkflowNodeTypeEnum.MCP]!;
const mcps = ref<AiMcpRespVO[]>([]);
const loading = ref(false);
const focusedIndex = ref<number>(); // 最近聚焦的入参下标，用于插入变量

const tools = computed(
  () =>
    mcps.value.find((mcp) => mcp.id === config.value.mcpId)?.toolSchemas || [],
); // 选中的 MCP 服务允许使用的工具
const selectedTool = computed(() =>
  tools.value.find((tool) => tool.name === config.value.toolName),
);
const schemaArguments = computed(() =>
  getWorkflowSchemaArguments(selectedTool.value?.inputSchema),
); // 选中工具的入参结构

/** 切换 MCP 服务：清空工具与入参，并回传名称 */
function handleMcpChange() {
  const mcp = mcps.value.find((item) => item.id === config.value.mcpId);
  if (mcp) {
    emit('resourceName', mcp.id, mcp.name);
  }
  config.value.toolName = undefined;
  config.value.arguments = [];
  focusedIndex.value = undefined;
}

/** 切换工具：按入参结构重建入参，保留同名入参已填写的值 */
function handleToolChange() {
  const current: WorkflowNameValue[] = config.value.arguments || [];
  config.value.arguments = schemaArguments.value.map((item) => ({
    name: item.name,
    value: current.find((argument) => argument.name === item.name)?.value || '',
  }));
  focusedIndex.value = undefined;
}

/** 点击变量：追加到最近聚焦的入参值；未聚焦时追加到第一个入参 */
function handleInsert(reference: string) {
  const target: undefined | WorkflowNameValue =
    config.value.arguments?.[focusedIndex.value ?? 0];
  if (target) {
    target.value = (target.value || '') + reference;
  }
}

/** 初始化 */
onMounted(async () => {
  loading.value = true;
  try {
    mcps.value = await getSimpleMcpList();
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Form layout="vertical">
    <Form.Item label="MCP 服务" required>
      <Select
        v-model:value="config.mcpId"
        class="w-full"
        placeholder="请选择 MCP 服务"
        show-search
        option-filter-prop="label"
        :loading="loading"
        :options="mcps.map((item) => ({ label: item.name, value: item.id }))"
        data-testid="workflow-mcp-select"
        @change="handleMcpChange"
      />
      <div class="text-muted-foreground mt-1 text-xs leading-[18px]">
        列出你可用的 MCP
        服务（启用，且已公开或由你创建）；运行时按发起用户再次校验
      </div>
    </Form.Item>
    <Form.Item label="工具" required>
      <Select
        v-model:value="config.toolName"
        class="w-full"
        placeholder="请选择工具"
        show-search
        option-filter-prop="label"
        :disabled="!config.mcpId"
        :options="
          tools.map((tool) => ({
            label: tool.title ? `${tool.title}（${tool.name}）` : tool.name,
            value: tool.name,
          }))
        "
        data-testid="workflow-mcp-tool-select"
        @change="handleToolChange"
      />
      <div
        v-if="selectedTool?.description"
        class="text-muted-foreground mt-1 text-xs leading-[18px]"
      >
        {{ selectedTool.description }}
      </div>
      <div
        v-else-if="config.mcpId && !loading && tools.length === 0"
        class="text-warning mt-1 text-xs leading-[18px]"
      >
        该 MCP 服务没有允许使用的工具，请先在 MCP 管理里测试连接并勾选工具
      </div>
    </Form.Item>
    <Form.Item label="入参">
      <NameValueList
        v-model="config.arguments"
        field="arguments"
        name-placeholder="入参名"
        @focus="(_field, index) => (focusedIndex = index)"
      />
      <SchemaArgumentHint :schema-arguments="schemaArguments" />
    </Form.Item>
    <Form.Item label="超时（秒）">
      <InputNumber
        v-model:value="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="timeout.max"
        :precision="0"
        :placeholder="`默认 ${timeout.default}`"
      />
    </Form.Item>
    <div class="text-muted-foreground mb-2 text-xs leading-[18px]">
      入参的值整串只是一个引用时保留原始类型，其它文本按工具的入参结构转成数字、布尔、对象、数组；不重试
    </div>
    <div class="text-muted-foreground text-xs">
      输出：
      <code v-pre>{{ 节点编号.text }}</code>
      （结果文本）、
      <code v-pre>{{ 节点编号.json }}</code>
      （结果是 JSON 时的解析结果）
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </Form>
</template>

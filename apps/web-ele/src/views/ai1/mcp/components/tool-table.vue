<script lang="ts" setup>
import type { TableInstance } from 'element-plus';

import type { AiMcpApi } from '#/api/ai1/mcp';

import { nextTick, ref, watch } from 'vue';

import { ElEmpty, ElTable, ElTableColumn, ElTag } from 'element-plus';

/** MCP 工具列表：只读展示接口返回的工具，市场、预览共用；selectable 时用于表单勾选允许的工具 */
defineOptions({ name: 'AiMcpToolTable' });

const props = withDefaults(
  defineProps<{
    allowedTools?: string[]; // 允许使用的工具名
    emptyText?: string; // 无数据时的提示
    maxHeight?: number; // 最大高度
    selectable?: boolean; // 是否可勾选
    selectionDisabled?: boolean; // 勾选是否禁用（工具列表已过期）
    showAllowed?: boolean; // 是否展示“允许使用”列
    tools?: AiMcpApi.McpTool[]; // 工具列表
  }>(),
  {
    allowedTools: () => [],
    emptyText: '暂无可用工具',
    maxHeight: 360,
    selectable: false,
    selectionDisabled: false,
    showAllowed: false,
    tools: () => [],
  },
);

const selectedTools = defineModel<string[]>('selected', { default: () => [] }); // 勾选的工具名

const tableRef = ref<TableInstance>(); // 表格 Ref
let syncing = false; // 是否正在回显勾选：期间忽略 selection-change

/** 勾选工具 */
function handleSelectionChange(rows: AiMcpApi.McpTool[]) {
  if (syncing) {
    return;
  }
  selectedTools.value = rows.map((tool) => tool.name);
}

/** 按 selectedTools 回显表格的勾选：与表格当前勾选一致时跳过 */
async function syncSelection() {
  if (!props.selectable) {
    return;
  }
  await nextTick();
  const table = tableRef.value;
  if (!table) {
    return;
  }
  const current = (table.getSelectionRows() as AiMcpApi.McpTool[])
    .map((tool) => tool.name)
    .toSorted()
    .join('\n');
  if (current === selectedTools.value.toSorted().join('\n')) {
    return;
  }
  syncing = true;
  try {
    table.clearSelection();
    props.tools.forEach((tool) => {
      if (selectedTools.value.includes(tool.name)) {
        table.toggleRowSelection(tool, true);
      }
    });
  } finally {
    syncing = false;
  }
}

watch(() => [props.tools, selectedTools.value], syncSelection, {
  immediate: true,
});
</script>

<template>
  <ElTable
    ref="tableRef"
    :data="tools"
    :max-height="maxHeight"
    row-key="name"
    stripe
    border
    show-overflow-tooltip
    @selection-change="handleSelectionChange"
  >
    <template #empty>
      <ElEmpty :description="emptyText" :image-size="60" />
    </template>
    <ElTableColumn
      v-if="selectable"
      type="selection"
      width="50"
      align="center"
      :selectable="() => !selectionDisabled"
    />
    <ElTableColumn label="序号" type="index" width="60" align="center" />
    <ElTableColumn
      label="工具名称"
      prop="name"
      min-width="140"
      align="center"
    />
    <ElTableColumn
      label="介绍"
      prop="description"
      min-width="220"
      align="center"
    />
    <ElTableColumn
      v-if="showAllowed"
      label="允许使用"
      width="90"
      align="center"
    >
      <template #default="{ row }">
        <ElTag :type="allowedTools.includes(row.name) ? 'success' : 'info'">
          {{ allowedTools.includes(row.name) ? '是' : '否' }}
        </ElTag>
      </template>
    </ElTableColumn>
  </ElTable>
</template>

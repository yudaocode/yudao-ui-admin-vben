<!-- MCP 工具列表：只读展示接口返回的工具，市场、预览共用；selectable 时用于表单勾选允许的工具，confirmable 时可勾选调用前确认 -->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus';

import type { AiMcpTool } from '#/api/ai/mcp';

import { nextTick, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  ElCheckbox,
  ElEmpty,
  ElTable,
  ElTableColumn,
  ElTag,
  ElTooltip,
} from 'element-plus';

defineOptions({ name: 'AiMcpToolTable' });

const props = withDefaults(
  defineProps<{
    allowedTools?: string[]; // 允许使用的工具名
    confirmable?: boolean; // 是否可勾选调用前确认
    emptyText?: string; // 无数据时的提示
    maxHeight?: number; // 最大高度
    selectable?: boolean; // 是否可勾选
    selectionDisabled?: boolean; // 勾选是否禁用（工具列表已过期）
    showAllowed?: boolean; // 是否展示“允许使用”列
    tools?: AiMcpTool[]; // 工具列表
  }>(),
  {
    allowedTools: () => [],
    confirmable: false,
    emptyText: '暂无可用工具',
    maxHeight: 360,
    selectable: false,
    selectionDisabled: false,
    showAllowed: false,
    tools: () => [],
  },
);

const selectedTools = defineModel<string[]>('selected', { default: () => [] }); // 勾选的工具名
const confirmTools = defineModel<string[]>('confirmed', { default: () => [] }); // 调用前需要用户确认的工具名

const tableRef = ref<TableInstance>();
let syncing = false; // 是否正在回显勾选：期间忽略 selection-change

/** 勾选工具 */
function handleSelectionChange(rows: AiMcpTool[]) {
  if (syncing) {
    return;
  }
  selectedTools.value = rows.map((tool) => tool.name);
}

/** 勾选调用前确认 */
function handleConfirmChange(name: string, checked: boolean) {
  confirmTools.value = checked
    ? [...confirmTools.value, name]
    : confirmTools.value.filter((item) => item !== name);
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
  const current = (table.getSelectionRows() as AiMcpTool[])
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
    <ElTableColumn v-if="confirmable" width="110" align="center">
      <template #header>
        <ElTooltip
          content="勾选后，Agent 调用该工具前需要用户在对话中确认；只对已允许的工具生效"
          placement="top"
        >
          <span class="inline-flex items-center gap-1">
            调用前确认
            <IconifyIcon icon="lucide:circle-help" class="size-3.5" />
          </span>
        </ElTooltip>
      </template>
      <template #default="{ row }">
        <ElCheckbox
          :model-value="confirmTools.includes(row.name)"
          :disabled="selectionDisabled || !selectedTools.includes(row.name)"
          @change="(value) => handleConfirmChange(row.name, !!value)"
        />
      </template>
    </ElTableColumn>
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

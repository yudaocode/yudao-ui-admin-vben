<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type { AiMcpApi } from '#/api/ai1/mcp';

import { computed } from 'vue';

import { Empty, Table, Tag } from 'ant-design-vue';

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

const columns = computed<TableColumnsType>(() => {
  const list: TableColumnsType = [
    {
      title: '序号',
      key: 'index',
      width: 60,
      align: 'center',
      customRender: ({ index }) => index + 1,
    },
    {
      title: '工具名称',
      dataIndex: 'name',
      align: 'center',
      ellipsis: true,
    },
    {
      title: '介绍',
      dataIndex: 'description',
      align: 'center',
      ellipsis: true,
    },
  ];
  if (props.showAllowed) {
    list.push({
      title: '允许使用',
      key: 'allowed',
      width: 90,
      align: 'center',
    });
  }
  return list;
});

/** 勾选配置 */
const rowSelection = computed(() =>
  props.selectable
    ? {
        selectedRowKeys: props.selectionDisabled ? [] : selectedTools.value,
        getCheckboxProps: () => ({ disabled: props.selectionDisabled }),
        onChange: (keys: (number | string)[]) => {
          selectedTools.value = keys.map(String);
        },
      }
    : undefined,
);
</script>

<template>
  <Table
    :columns="columns"
    :data-source="tools"
    :pagination="false"
    :row-selection="rowSelection"
    :scroll="{ y: maxHeight }"
    row-key="name"
    size="small"
    bordered
  >
    <template #emptyText>
      <Empty :description="emptyText" />
    </template>
    <template #bodyCell="{ column, record }">
      <template v-if="column.key === 'allowed'">
        <Tag
          :color="allowedTools.includes(record.name) ? 'success' : 'default'"
        >
          {{ allowedTools.includes(record.name) ? '是' : '否' }}
        </Tag>
      </template>
    </template>
  </Table>
</template>

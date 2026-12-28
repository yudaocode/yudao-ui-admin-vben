<!--
  大屏设计器的快捷键帮助：列表来自 utils/shortcuts.ts 的 getShortcutHelp，与实际绑定的按键是同一份，按当前平台显示 ⌘ 或 Ctrl。
  由工具栏的「快捷键」按钮或按 ? 打开。根节点用 ConfigProvider 套设计器深色主题，让弹窗也是深色
-->
<script lang="ts" setup>
import {
  getShortcutHelp,
  isMacPlatform,
} from '@vben/plugins/ajreport/dashboard/designer-shared';

import { ConfigProvider, Modal, Table } from 'ant-design-vue';

import { dashboardDesignerTheme } from '../theme';

defineOptions({ name: 'AjShortcutHelp' });

defineProps<{
  modelValue?: boolean;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const mac = isMacPlatform();
const items = getShortcutHelp(mac);

const columns = [
  { title: '操作', dataIndex: 'label', key: 'label', width: 150 },
  { title: '按键', dataIndex: 'keys', key: 'keys', width: 190 },
  { title: '说明', dataIndex: 'note', key: 'note' },
];
</script>

<template>
  <ConfigProvider :theme="dashboardDesignerTheme">
    <Modal
      :open="modelValue"
      title="快捷键"
      :width="560"
      :footer="null"
      @update:open="(value: boolean) => emit('update:modelValue', value)"
    >
      <div class="mb-[8px] text-[12px] text-[#8a96a3]">
        当前平台：{{ mac ? 'macOS（⌘ 为 Command 键）' : 'Windows / Linux' }}。
        在输入框、下拉框里输入时，除保存外的快捷键不生效。
      </div>
      <Table
        :columns="columns"
        :data-source="items"
        :pagination="false"
        :row-key="(_record: any, index?: number) => String(index)"
        size="small"
        bordered
      >
        <template #bodyCell="{ column, record }">
          <span v-if="column.key === 'keys'" class="font-mono">
            {{ record.keys }}
          </span>
        </template>
      </Table>
    </Modal>
  </ConfigProvider>
</template>

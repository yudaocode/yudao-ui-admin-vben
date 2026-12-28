<!-- 表格列编辑（复杂列）：多行表头，每列的标题、字段、宽度、对齐、合并与单元格类型、底部聚合等允许属性；改完整体写回表格 -->
<script lang="ts" setup>
import type { PrintOptionMeta } from '@vben/plugins/ajreport/runtime';

import { computed, ref, watch } from 'vue';

import { COLUMN_KEYS } from '@vben/plugins/ajreport';
import { PRINT_OPTION_CATALOG } from '@vben/plugins/ajreport/runtime';

import {
  ElButton,
  ElCollapse,
  ElCollapseItem,
  ElForm,
  ElFormItem,
  ElOption,
  ElSelect,
} from 'element-plus';

import DraftInput from './draft-input.vue';
import OptionEditor from './option-editor.vue';

defineOptions({ name: 'PrintColumnsEditor' });

const props = defineProps<{
  columns: any[][];
  fieldOptions: { label: string; value: string }[];
}>();
const emit = defineEmits<{
  change: [columns: any[][]];
}>();

const COLUMN_OPTIONS: { key: string; meta: PrintOptionMeta }[] = [
  ...COLUMN_KEYS,
]
  .filter((key) => !['field', 'title', 'width'].includes(key))
  .flatMap((key) => {
    const meta = PRINT_OPTION_CATALOG[key];
    return meta ? [{ key, meta }] : [];
  }); // 列属性：允许清单里除标题、字段、宽度外、目录里有的

const rows = ref<any[][]>([]);
const expanded = ref<(number | string)[]>([]);

/** 外部列变化（切换选中、撤销）时重建本地副本，编辑不直接改 props */
watch(
  () => props.columns,
  (columns) => {
    rows.value = JSON.parse(
      JSON.stringify(columns?.length ? columns : [[]]),
    ) as any[][];
  },
  { deep: true, immediate: true },
);

/** 提交整份列；字段清空即未绑定，去掉 field 键（后端不接受空字段） */
function commit() {
  const columns = JSON.parse(JSON.stringify(rows.value)) as any[][];
  columns.forEach((row) =>
    row.forEach((column) => {
      if (!column.field) {
        delete column.field;
      }
    }),
  );
  emit('change', columns);
}

/** 修改列属性：空值恢复默认，去掉该键 */
function setColumnOption(column: Record<string, any>, key: string, value: any) {
  if (value === undefined) {
    Reflect.deleteProperty(column, key);
  } else {
    column[key] = value;
  }
  commit();
}

/** 修改标题 */
function setTitle(column: Record<string, any>, value: string) {
  column.title = value;
  commit();
}

/** 修改宽度：清空时去掉该键 */
function setWidth(column: Record<string, any>, value: null | number) {
  if (value === null) {
    delete column.width;
  } else {
    column.width = value;
  }
  commit();
}

// 字段下拉：选项之外的字段输入后按回车（allow-create）或失焦提交
const searchText = ref('');

/** 按名称匹配字段 */
function matchOption(input: string, option?: Record<string, any>) {
  return String(option?.label ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

const filteredFieldOptions = computed(() =>
  props.fieldOptions.filter((item) => matchOption(searchText.value, item)),
);

/** 设置列的字段 */
function setField(column: Record<string, any>, value: any) {
  searchText.value = '';
  column.field = value ?? '';
  commit();
}

/** 提交输入的字段 */
function commitSearch(column: Record<string, any>) {
  const text = searchText.value;
  searchText.value = '';
  if (text && text !== column.field) {
    setField(column, text);
  }
}

/** 下拉收起（失焦）时提交未选择的输入文本 */
function handleFieldVisibleChange(
  visible: boolean,
  column: Record<string, any>,
) {
  if (!visible) {
    commitSearch(column);
  }
}

/** 在表头行末尾加一列 */
function addColumn(rowIndex: number) {
  const row = rows.value[rowIndex];
  if (!row) {
    return;
  }
  row.push({ title: `列 ${row.length + 1}`, width: 80 });
  commit();
}

/** 删除列 */
function removeColumn(rowIndex: number, columnIndex: number) {
  rows.value[rowIndex]?.splice(columnIndex, 1);
  commit();
}

/** 左移 / 右移列 */
function move(rowIndex: number, columnIndex: number, delta: number) {
  const row = rows.value[rowIndex];
  if (!row) {
    return;
  }
  const [column] = row.splice(columnIndex, 1);
  row.splice(columnIndex + delta, 0, column);
  commit();
}

/** 在最上方加一行表头：合并下方全部列，宽度取下方未合并列的宽度和 */
function addRow() {
  const first = rows.value[0];
  const width = first?.reduce(
    (sum, column) => sum + (column.colspan > 1 ? 0 : column.width || 0),
    0,
  );
  rows.value.unshift([
    { title: '表头', width: width || 200, colspan: first?.length || 1 },
  ]);
  commit();
}

/** 删除表头行 */
function removeRow(rowIndex: number) {
  rows.value.splice(rowIndex, 1);
  commit();
}
</script>

<template>
  <div class="aj-print-columns-editor">
    <div v-for="(row, rowIndex) in rows" :key="rowIndex" class="mb-2">
      <div
        class="text-muted-foreground flex items-center justify-between text-xs"
      >
        <span>表头第 {{ rowIndex + 1 }} 行（{{ row.length }} 列）</span>
        <span>
          <ElButton
            size="small"
            type="primary"
            link
            @click="addColumn(rowIndex)"
          >
            加列
          </ElButton>
          <ElButton
            v-if="rows.length > 1"
            size="small"
            type="danger"
            link
            @click="removeRow(rowIndex)"
          >
            删行
          </ElButton>
        </span>
      </div>
      <ElCollapse v-model="expanded">
        <ElCollapseItem
          v-for="(column, columnIndex) in row"
          :key="`${rowIndex}-${columnIndex}`"
          :name="`${rowIndex}-${columnIndex}`"
        >
          <template #title>
            <span class="truncate">
              {{ columnIndex + 1 }}. {{ column.title || '（无标题）' }}
              <span class="text-muted-foreground">
                {{ column.field || '' }}
              </span>
            </span>
          </template>
          <ElForm label-position="top" size="small" @submit.prevent>
            <div class="grid grid-cols-2 gap-x-2">
              <ElFormItem class="!mb-1.5" label="标题">
                <DraftInput
                  :value="column.title"
                  @change="(value: string) => setTitle(column, value)"
                />
              </ElFormItem>
              <ElFormItem class="!mb-1.5" label="字段">
                <ElSelect
                  :filter-method="(text: string) => (searchText = text)"
                  :model-value="column.field || undefined"
                  allow-create
                  clearable
                  default-first-option
                  filterable
                  style="width: 100%"
                  @change="(value: any) => setField(column, value)"
                  @visible-change="
                    (visible: boolean) =>
                      handleFieldVisibleChange(visible, column)
                  "
                >
                  <ElOption
                    v-for="item in filteredFieldOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </ElSelect>
              </ElFormItem>
              <ElFormItem class="!mb-1.5" label="宽度（pt）">
                <DraftInput
                  :min="1"
                  :precision="1"
                  :value="column.width"
                  type="number"
                  @change="(value: null | number) => setWidth(column, value)"
                />
              </ElFormItem>
              <ElFormItem
                v-for="item in COLUMN_OPTIONS"
                :key="item.key"
                class="!mb-1.5"
                :label="item.meta.label"
              >
                <OptionEditor
                  :meta="item.meta"
                  :name="item.key"
                  :value="column[item.key]"
                  @change="
                    (value: any) => setColumnOption(column, item.key, value)
                  "
                />
              </ElFormItem>
            </div>
            <div class="flex justify-end gap-2">
              <ElButton
                :disabled="columnIndex === 0"
                size="small"
                @click="move(rowIndex, columnIndex, -1)"
              >
                左移
              </ElButton>
              <ElButton
                :disabled="columnIndex === row.length - 1"
                size="small"
                @click="move(rowIndex, columnIndex, 1)"
              >
                右移
              </ElButton>
              <ElButton
                type="danger"
                :disabled="row.length <= 1"
                size="small"
                @click="removeColumn(rowIndex, columnIndex)"
              >
                删除列
              </ElButton>
            </div>
          </ElForm>
        </ElCollapseItem>
      </ElCollapse>
    </div>
    <ElButton class="mt-2" size="small" @click="addRow">加一行表头</ElButton>
  </div>
</template>

<script lang="ts" setup>
import type { AjWordActiveRow } from '@vben/plugins/ajreport/runtime';

import type { RowForm } from '../designer-shared';

import { ref, watch } from 'vue';

import {
  ElCheckbox,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElSelect,
  ElSwitch,
} from 'element-plus';

/**
 * 明细行设置表单（经典设计器放右侧页签，工作台放顶部气泡）：
 * 表单值由宿主持有，这里只显示并把修改回传，宿主写回文档。
 */
defineOptions({ name: 'ReportAjWordRowLoopForm' });

const props = defineProps<{
  activeRow: AjWordActiveRow;
  dataSetOptions: string[];
  form: RowForm;
  // 提示文字的字号：工作台气泡里更小
  hintClass?: string;
}>();

const emit = defineEmits<{
  // 提交修改：宿主合并后写回当前行
  change: [patch: Partial<RowForm>];
}>();

// 提示文字输入中的草稿：失焦或回车时才提交（同 el-input 的 change）
const placeholderDraft = ref(props.form.emptyPlaceholderText);
watch(
  () => props.form.emptyPlaceholderText,
  (value) => {
    placeholderDraft.value = value;
  },
);

/** 提交空数据时的占位文字 */
function commitPlaceholder() {
  emit('change', { emptyPlaceholderText: placeholderDraft.value });
}

const EMPTY_STRATEGY_OPTIONS = [
  { label: '保留空行', value: 'keep-blank' },
  { label: '删除该行', value: 'remove' },
  { label: '显示提示', value: 'placeholder' },
]; // 无数据时的处理方式
</script>

<template>
  <ElForm class="text-sm" label-width="70px" label-position="left">
    <ElFormItem label="位置">
      <span class="text-muted-foreground text-[13px]">
        表格 {{ activeRow.tableId }} · 第 {{ activeRow.rowIndex + 1 }} 行
      </span>
    </ElFormItem>
    <ElFormItem label="明细行">
      <ElSwitch
        :model-value="form.enabled"
        @change="(value) => emit('change', { enabled: !!value })"
      />
    </ElFormItem>
    <template v-if="form.enabled">
      <ElFormItem label="数据集">
        <!-- 下拉不挂到 body，留在气泡内，避免点选项时被当作气泡外点击而关闭 -->
        <ElSelect
          class="w-full"
          :teleported="false"
          :model-value="form.listKey"
          @change="(value: any) => emit('change', { listKey: String(value) })"
        >
          <ElOption
            v-for="code in dataSetOptions"
            :key="code"
            :label="code"
            :value="code"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="无数据时">
        <ElSelect
          class="w-full"
          :teleported="false"
          :model-value="form.emptyStrategy"
          @change="
            (value: any) =>
              emit('change', {
                emptyStrategy: value as RowForm['emptyStrategy'],
              })
          "
        >
          <ElOption
            v-for="item in EMPTY_STRATEGY_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="form.emptyStrategy === 'placeholder'" label="提示文字">
        <ElInput
          v-model="placeholderDraft"
          placeholder="暂无明细数据"
          @blur="commitPlaceholder"
          @keyup.enter="commitPlaceholder"
        />
      </ElFormItem>
      <ElFormItem label="表头">
        <ElCheckbox
          :model-value="form.repeatHeaderRow"
          :disabled="activeRow.rowIndex === 0"
          @change="(value: any) => emit('change', { repeatHeaderRow: !!value })"
        >
          跨页重复第一行
        </ElCheckbox>
      </ElFormItem>
    </template>
    <div
      class="text-muted-foreground leading-[18px]"
      :class="hintClass ?? 'text-xs'"
    >
      明细行按数据集的每行数据复制一行，只支持单层；行里不能有跨行合并的单元格
    </div>
  </ElForm>
</template>

<script lang="ts" setup>
import type { AjWordActiveRow } from '@vben/plugins/ajreport/runtime';

import type { RowForm } from '../designer-shared';

import { ref, watch } from 'vue';

import {
  Checkbox,
  Form,
  FormItem,
  Input,
  Select,
  Switch,
} from 'ant-design-vue';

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

/** 下拉挂在气泡内，避免点选项时被当作气泡外点击而关闭 */
function popupContainer(node: HTMLElement) {
  return node.parentElement ?? document.body;
}
</script>

<template>
  <Form
    class="text-sm"
    :colon="false"
    :label-col="{ style: { width: '70px' } }"
    label-align="left"
  >
    <FormItem label="位置">
      <span class="text-muted-foreground text-[13px]">
        表格 {{ activeRow.tableId }} · 第 {{ activeRow.rowIndex + 1 }} 行
      </span>
    </FormItem>
    <FormItem label="明细行">
      <Switch
        :checked="form.enabled"
        @change="(value) => emit('change', { enabled: !!value })"
      />
    </FormItem>
    <template v-if="form.enabled">
      <FormItem label="数据集">
        <Select
          class="w-full"
          :get-popup-container="popupContainer"
          :options="
            dataSetOptions.map((code) => ({ label: code, value: code }))
          "
          :value="form.listKey"
          @change="(value) => emit('change', { listKey: String(value) })"
        />
      </FormItem>
      <FormItem label="无数据时">
        <Select
          class="w-full"
          :get-popup-container="popupContainer"
          :options="[
            { label: '保留空行', value: 'keep-blank' },
            { label: '删除该行', value: 'remove' },
            { label: '显示提示', value: 'placeholder' },
          ]"
          :value="form.emptyStrategy"
          @change="
            (value) =>
              emit('change', {
                emptyStrategy: value as RowForm['emptyStrategy'],
              })
          "
        />
      </FormItem>
      <FormItem v-if="form.emptyStrategy === 'placeholder'" label="提示文字">
        <Input
          placeholder="暂无明细数据"
          v-model:value="placeholderDraft"
          @blur="commitPlaceholder"
          @press-enter="commitPlaceholder"
        />
      </FormItem>
      <FormItem label="表头">
        <Checkbox
          :checked="form.repeatHeaderRow"
          :disabled="activeRow.rowIndex === 0"
          @change="
            (event) => emit('change', { repeatHeaderRow: event.target.checked })
          "
        >
          跨页重复第一行
        </Checkbox>
      </FormItem>
    </template>
    <div
      class="text-muted-foreground leading-[18px]"
      :class="hintClass ?? 'text-xs'"
    >
      明细行按数据集的每行数据复制一行，只支持单层；行里不能有跨行合并的单元格
    </div>
  </Form>
</template>

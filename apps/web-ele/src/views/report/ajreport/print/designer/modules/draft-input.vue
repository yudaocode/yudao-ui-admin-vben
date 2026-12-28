<script lang="ts" setup>
import { ref, watch } from 'vue';

import { ElInput, ElInputNumber } from 'element-plus';

/**
 * 属性输入框：输入只改本地草稿，失焦、回车（数字还包括点步进按钮）或清空时才提交；外部值变化（切换选中、撤销）时同步草稿。
 * 只绑 value 不留草稿的输入框会在每次输入后被重置回原值，改不动。
 * 文本、多行文本提交字符串；数字提交 number，清空时提交 null
 */
defineOptions({ name: 'PrintDraftInput' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    max?: number;
    min?: number;
    placeholder?: string;
    precision?: number;
    rows?: number;
    step?: number;
    type?: 'number' | 'text' | 'textarea';
    value?: null | number | string;
  }>(),
  {
    clearable: false,
    max: undefined,
    min: undefined,
    placeholder: undefined,
    precision: undefined,
    rows: 2,
    step: 1,
    type: 'text',
    value: undefined,
  },
);

const emit = defineEmits<{
  change: [value: any];
}>();

/** 转成文本：null、undefined 为空串 */
function toText(value: unknown) {
  return value === undefined || value === null ? '' : String(value);
}

/** 转成数字，空值或非数字为 null */
function toNumber(value: unknown): null | number {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

const draft = ref(toText(props.value));
// 清空时 InputNumber 回传 null 或 undefined，由 toNumber 统一归一
const numberDraft = ref<null | number | undefined>(
  toNumber(props.value) ?? undefined,
);
watch(
  () => props.value,
  (value) => {
    draft.value = toText(value);
    numberDraft.value = toNumber(value) ?? undefined;
  },
);

/** 文本：与当前值不同才提交 */
function commitText() {
  if (draft.value !== toText(props.value)) {
    emit('change', draft.value);
  }
}

/** 清空按钮：点击清除时立即提交空值；退格删空仍等失焦、回车 */
function handleTextClear() {
  emit('change', '');
}

/** 数字：与当前值不同才提交 */
function commitNumber(value: null | number = toNumber(numberDraft.value)) {
  if (value !== toNumber(props.value)) {
    emit('change', value);
  }
}

/** 步进按钮、失焦或回车使数值确认变化时提交（InputNumber 的 change 事件；回车经原生 change 触发，不再另挂回车处理） */
function handleNumberChange(value: null | number | undefined) {
  return commitNumber(toNumber(value));
}
</script>

<template>
  <ElInputNumber
    v-if="type === 'number'"
    v-model="numberDraft"
    :controls="true"
    :max="max"
    :min="min"
    :placeholder="placeholder"
    :precision="precision"
    :step="step"
    style="width: 100%"
    @blur="commitNumber()"
    @change="handleNumberChange"
  />
  <ElInput
    v-else-if="type === 'textarea'"
    v-model="draft"
    type="textarea"
    :clearable="clearable"
    :placeholder="placeholder"
    :rows="rows"
    @blur="commitText"
    @clear="handleTextClear"
  />
  <ElInput
    v-else
    v-model="draft"
    :clearable="clearable"
    :placeholder="placeholder"
    @blur="commitText"
    @clear="handleTextClear"
    @keydown.enter="commitText"
  />
</template>

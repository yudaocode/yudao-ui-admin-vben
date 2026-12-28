<script lang="ts" setup>
import { ref, watch } from 'vue';

import { Input, InputNumber } from 'ant-design-vue';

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
// 清空时 InputNumber 运行时回传 null，由 toNumber 统一归一
const numberDraft = ref<number | string | undefined>(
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
function handleTextChange(event: Event) {
  if (event.type === 'click' && draft.value === '') {
    emit('change', '');
  }
}

/** 数字：与当前值不同才提交 */
function commitNumber(value: null | number = toNumber(numberDraft.value)) {
  if (value !== toNumber(props.value)) {
    emit('change', value);
  }
}

/** 步进时提交数值 */
function handleStep(value: number | string) {
  return commitNumber(toNumber(value));
}
</script>

<template>
  <InputNumber
    v-if="type === 'number'"
    v-model:value="numberDraft"
    :max="max"
    :min="min"
    :placeholder="placeholder"
    :precision="precision"
    :step="step"
    style="width: 100%"
    @blur="commitNumber()"
    @press-enter="commitNumber()"
    @step="handleStep"
  />
  <Input.TextArea
    v-else-if="type === 'textarea'"
    v-model:value="draft"
    :allow-clear="clearable"
    :placeholder="placeholder"
    :rows="rows"
    @blur="commitText"
    @change="handleTextChange"
  />
  <Input
    v-else
    v-model:value="draft"
    :allow-clear="clearable"
    :placeholder="placeholder"
    @blur="commitText"
    @change="handleTextChange"
    @press-enter="commitText"
  />
</template>

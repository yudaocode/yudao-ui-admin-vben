<script lang="ts" setup>
import type { PrintOptionMeta } from '@vben/plugins/ajreport/runtime';

import { computed, ref } from 'vue';

import { getSwitchContract } from '@vben/plugins/ajreport/runtime';

import { Select, Switch } from 'antdv-next';

import DraftInput from './draft-input.vue';

/**
 * 单个属性的编辑控件：按属性目录的控件类型渲染，按取值类型转换；空值表示恢复引擎默认
 * name：属性名，开关按该属性自己的序列化合同读写（见 option-catalog 的 getSwitchContract）
 */
defineOptions({ name: 'PrintOptionEditor' });

const props = defineProps<{
  meta: PrintOptionMeta;
  name?: string;
  value: any;
}>();
const emit = defineEmits<{
  change: [value: any];
}>();

const switchContract = computed(() => getSwitchContract(props.name));

const selectValue = computed(() =>
  props.value === undefined || props.value === null ? '' : String(props.value),
);

/** 按取值类型转换：空串恢复默认 */
function emitValue(raw: any) {
  if (raw === '' || raw === null || raw === undefined) {
    emit('change', undefined);
    return;
  }
  if (props.meta.valueType === 'number') {
    const number = Number(raw);
    emit('change', Number.isFinite(number) ? number : undefined);
  } else if (props.meta.valueType === 'boolean') {
    emit('change', raw === true || raw === 'true');
  } else {
    emit('change', String(raw));
  }
}

// 可输入新值的下拉：选项之外的值输入后按回车或失焦提交
const searchText = ref('');

/** 按名称或值匹配选项 */
function matchOption(input: string, option?: Record<string, any>) {
  const keyword = input.toLowerCase();
  return (
    String(option?.label ?? '')
      .toLowerCase()
      .includes(keyword) ||
    String(option?.value ?? '')
      .toLowerCase()
      .includes(keyword)
  );
}

/** 选中选项 */
function handleSelectChange(value: any) {
  searchText.value = '';
  emitValue(value);
}

/** 提交输入的新值 */
function commitSearch() {
  const text = searchText.value;
  searchText.value = '';
  if (text && text !== selectValue.value) {
    emitValue(text);
  }
}

/** 回车且没有匹配项时提交输入的新值 */
function handleSelectKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || !searchText.value) {
    return;
  }
  const hasMatch = props.meta.options.some((item) =>
    matchOption(searchText.value, item),
  );
  if (!hasMatch) {
    commitSearch();
  }
}

const colorValue = computed(() =>
  /^#[0-9a-f]{6}$/i.test(props.value || '') ? props.value : '#000000',
); // 颜色：原生取色框，只接受六位 hex，空值时仅回退展示 #000000，不改动外部值

/** 取色后提交颜色 */
function handleColorInput(event: Event) {
  const color = (event.target as HTMLInputElement).value;
  emit('change', color || undefined);
}
</script>

<template>
  <Select
    v-if="meta.control === 'select'"
    :filter-option="matchOption"
    :options="meta.options"
    :value="selectValue || undefined"
    show-search
    style="width: 100%"
    @blur="commitSearch"
    @change="handleSelectChange"
    @input-keydown="handleSelectKeydown"
    @search="(text: string) => (searchText = text)"
  />
  <Switch
    v-else-if="meta.control === 'switch'"
    :checked="switchContract.isOn(value)"
    @change="
      (checked: any) =>
        emit('change', checked ? switchContract.on : switchContract.off)
    "
  />
  <DraftInput
    v-else-if="meta.control === 'number'"
    :value="
      typeof value === 'number' ? value : value ? Number(value) : undefined
    "
    type="number"
    @change="(number: null | number) => emit('change', number ?? undefined)"
  />
  <div
    v-else-if="meta.control === 'color'"
    class="flex w-full items-center gap-1.5"
  >
    <input
      :value="colorValue"
      class="h-8 w-14 cursor-pointer rounded border border-solid border-border bg-background p-0.5"
      type="color"
      @input="handleColorInput"
    />
    <DraftInput
      :value="value"
      clearable
      @change="(text: string) => emit('change', text || undefined)"
    />
  </div>
  <DraftInput
    v-else
    :rows="2"
    :type="meta.control === 'textarea' ? 'textarea' : 'text'"
    :value="value"
    clearable
    @change="(text: string) => emitValue(text)"
  />
</template>

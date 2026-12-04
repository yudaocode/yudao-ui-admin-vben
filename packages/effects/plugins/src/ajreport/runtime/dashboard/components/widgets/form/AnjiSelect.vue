<!--
  AJ-Report components/AnjiPlus/anji-select.vue 的最小移植，仅保留 widgetSelect 用到的“本地选项”能力：
  value（v-model:value）、placeholder、localOptions、label、option、clearable。
  远程数据（url / dictCode）、多选、allowCreate 等 widgetSelect 没用到的能力未移植。
-->
<script lang="ts" setup>
import { computed, ref, watch } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

defineOptions({ name: 'AnjiSelect' });

const props = defineProps({
  value: {
    type: null,
    default: undefined,
  },
  placeholder: {
    type: null,
    default: undefined,
  },
  label: {
    type: String,
    default: 'text',
  },
  option: {
    type: String,
    default: 'id',
  },
  localOptions: {
    type: null,
    default: undefined,
  },
  clearable: {
    type: Boolean,
    default: true,
  },
});
const emit = defineEmits(['update:value', 'change']);

const options = computed(() => props.localOptions);
const selectValue = ref<null | string>(null);

watch(
  () => props.value,
  (val) => {
    selectValue.value = val == null ? '' : `${val}`;
  },
  { immediate: true },
);

/** 选中后回传值，并带上对应的选项 */
const change = (value: string | undefined) => {
  emit('update:value', value);
  // 根据当前值，找出对应的选项
  const optionItem = Object.values(options.value || {}).find((item: any) =>
    looseEqualsSelected(item[props.option], value),
  );
  emit('change', value, optionItem);
};

/**
 * 选项值与选中值按 `==` 的规则比较：选中值是选项 value 的字符串（清空时为 undefined），
 * 选项值来自数据，可能是数字。与原 `item[props.option] == value` 对原始类型的结果相同
 */
const looseEqualsSelected = (
  optionValue: unknown,
  value: string | undefined,
) => {
  if (value == null) return optionValue == null;
  if (typeof optionValue === 'string') return optionValue === value;
  return optionValue != null && Number(optionValue) === Number(value);
};

/** 根据用户配置的label，生成对应的标签 */
const getItemLabel = (item: any, label: string) => {
  if (!label.includes('${')) {
    return item[label];
  }
  const reg = /\$\{[a-zA-Z0-9]*\}/g;
  const list = label.match(reg)!;
  let result = label;
  for (let i = 0; i < list.length; i++) {
    const sub = list[i]!;
    const key = sub.replace('${', '').replace('}', '');
    result = result.replace(sub, item[key]);
  }
  return result;
};
</script>

<template>
  <div>
    <ElSelect
      v-model="selectValue"
      :clearable="clearable"
      filterable
      class="filter-item !w-full"
      :placeholder="placeholder"
      @change="change"
    >
      <ElOption
        v-for="(item, index) in options"
        :key="index"
        :label="getItemLabel(item, label)"
        :value="`${item[option]}`"
      />
    </ElSelect>
  </div>
</template>

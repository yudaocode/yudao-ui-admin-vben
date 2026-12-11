<!--
  大屏下拉组件的界面（运行时 widgetSelect.vue 算好选项、样式，选中后向联动目标发送）：
  mode 为 radio 时是单选按钮组，否则是可搜索、可清空的下拉框（源 AnjiSelect）
-->
<script lang="ts" setup>
import type { CSSProperties, PropType } from 'vue';

import { computed } from 'vue';

import { RadioButton, RadioGroup, Select } from 'ant-design-vue';

defineOptions({ name: 'AjWidgetSelectView' });

const props = defineProps({
  mode: { type: String as PropType<'radio' | 'select'>, default: 'select' },
  modelValue: { type: null, default: undefined },
  options: {
    type: Array as PropType<{ label: string; value: any }[]>,
    default: () => [],
  },
  placeholder: { type: String, default: undefined },
  selectStyle: { type: Object as PropType<CSSProperties>, default: () => ({}) },
});
const emit = defineEmits<{
  change: [value: any];
  'update:modelValue': [value: any];
}>();

/** 运行时用 '' 表示未选；antd 的下拉框只有 undefined 才显示占位文字 */
const selectValue = computed(() =>
  props.modelValue === '' || props.modelValue === null
    ? undefined
    : props.modelValue,
);

/** 选中（含清空）：先回写值，再通知运行时联动 */
const handleChange = (value: any) => {
  emit('update:modelValue', value);
  emit('change', value);
};

/** 单选按钮组的 change 参数是事件，取其中的值 */
const handleRadioChange = (event: any) => handleChange(event?.target?.value);
</script>

<template>
  <RadioGroup
    v-if="mode === 'radio'"
    class="radio-button-custom"
    :value="modelValue"
    button-style="solid"
    :style="selectStyle"
    @change="handleRadioChange"
  >
    <RadioButton v-for="item in options" :key="item.value" :value="item.value">
      {{ item.label }}
    </RadioButton>
  </RadioGroup>
  <div v-else class="select" :style="selectStyle">
    <Select
      :value="selectValue"
      allow-clear
      show-search
      option-filter-prop="label"
      class="filter-item !w-full"
      :options="options"
      :placeholder="placeholder"
      @change="handleChange"
    />
  </div>
</template>

<style scoped lang="scss">
.select {
  :deep(.ant-select) {
    height: 100%;

    .ant-select-selector {
      align-items: center;
      height: 100%;
      color: inherit;
      background: inherit;
    }

    .ant-select-selection-placeholder {
      font-family: sans-serif;
      font-size: 16px;
      font-weight: normal;
      color: inherit;
    }

    .ant-select-selection-item,
    .ant-select-selection-search-input {
      color: inherit;
    }

    .ant-select-arrow,
    .ant-select-clear {
      color: inherit;
      background: transparent;
    }
  }
}

.radio-button-custom {
  display: flex;
  flex-direction: row;

  :deep(.ant-radio-button-wrapper) {
    display: flex;
    flex: 1;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    height: 100% !important;
    padding: 0 !important;
    font-size: 16px;
    color: inherit;
    background: inherit;
  }

  :deep(.ant-radio-button-wrapper-checked) {
    color: #fff !important;
    background-color: #40a0ffb3 !important;
    border: 1px solid #fff !important;
  }
}
</style>

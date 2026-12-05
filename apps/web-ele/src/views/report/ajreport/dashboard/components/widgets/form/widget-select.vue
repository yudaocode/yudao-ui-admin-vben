<!--
  大屏下拉组件的界面（运行时 widgetSelect.vue 算好选项、样式，选中后向联动目标发送）：
  mode 为 radio 时是单选按钮组，否则是可搜索、可清空的下拉框（源 AnjiSelect）
-->
<script lang="ts" setup>
import type { CSSProperties, PropType } from 'vue';

import { ElOption, ElRadioButton, ElRadioGroup, ElSelect } from 'element-plus';

defineOptions({ name: 'AjWidgetSelectView' });

defineProps({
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

/** 选中（含清空）：先回写值，再通知运行时联动 */
const handleChange = (value: any) => {
  emit('update:modelValue', value);
  emit('change', value);
};
</script>

<template>
  <ElRadioGroup
    v-if="mode === 'radio'"
    class="el-radio-button-custom"
    :model-value="modelValue"
    size="default"
    :style="selectStyle"
    @change="handleChange"
  >
    <ElRadioButton
      v-for="item in options"
      :key="item.value"
      :value="item.value"
    >
      {{ item.label }}
    </ElRadioButton>
  </ElRadioGroup>
  <div v-else class="select" :style="selectStyle">
    <ElSelect
      :model-value="modelValue"
      clearable
      filterable
      class="filter-item !w-full"
      :placeholder="placeholder"
      @change="handleChange"
    >
      <ElOption
        v-for="(item, index) in options"
        :key="index"
        :label="item.label"
        :value="item.value"
      />
    </ElSelect>
  </div>
</template>

<style scoped lang="scss">
.select {
  :deep(.el-select) {
    height: 100%;

    .el-select__wrapper {
      height: 100%;
      color: inherit;
      background: inherit;
    }

    .el-select__placeholder {
      font-family: sans-serif;
      font-size: 16px;
      font-weight: normal;
      color: inherit;
    }

    .el-select__selected-item {
      color: inherit;
    }
  }
}

.el-radio-button-custom {
  display: flex;
  flex-direction: row;

  :deep(.el-radio-button) {
    flex: 1;
    height: 100% !important;
  }

  :deep(.el-radio-button__inner) {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    width: 100% !important;
    height: 100% !important;
    padding: 0 !important;
    font-size: 16px;
    color: inherit;
    background: inherit;
  }

  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
    color: #fff !important;
    background-color: #40a0ffb3 !important;
    border: 1px solid #fff !important;
  }
}
</style>

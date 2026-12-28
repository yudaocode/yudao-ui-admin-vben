<!-- 工资条模板选择器 -->
<script lang="ts" setup>
import type { HrmSalarySlipTemplateRespVO } from '#/api/hrm/salary/slip/template';

import { ElOption, ElSelect } from 'element-plus';

defineOptions({ name: 'HrmSalarySlipTemplateSelect', inheritAttrs: false });

const props = defineProps<{
  options: HrmSalarySlipTemplateRespVO[]; // 父级已加载的工资条模板
}>();

const modelValue = defineModel<number>(); // 工资条模板编号

/** 格式化选中值 */
function format(...args: [value?: number]) {
  const id = args.length > 0 ? args[0] : modelValue.value;
  return props.options.find((item) => item.id === id)?.name ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    filterable
    placeholder="请选择工资条模板"
  >
    <ElOption
      v-for="item in options"
      :key="item.id"
      :label="item.name"
      :value="item.id!"
    />
  </ElSelect>
</template>

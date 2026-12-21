<script lang="ts" setup>
import { onMounted, ref, watch } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import {
  getPerformanceAssessmentTemplate,
  getSimplePerformanceAssessmentTemplateList,
} from '#/api/hrm/performance/config/assessment-template';

defineOptions({ name: 'HrmPerformanceAssessmentTemplateSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    placeholder?: string;
  }>(),
  {
    clearable: true,
    disabled: false,
    placeholder: '请选择考核模板',
  },
);

const modelValue = defineModel<number>();

const options = ref<{ label: string; value: number }[]>([]);

/** 加载考核模板选项 */
async function loadOptions() {
  const list = await getSimplePerformanceAssessmentTemplateList();
  options.value = list.map((item) => ({
    label: item.name,
    value: item.id!,
  }));
  if (modelValue.value) {
    await ensureSelectedOption(modelValue.value);
  }
}

/** 补充已选模板选项 */
async function ensureSelectedOption(id: number) {
  if (options.value.some((item) => item.value === id)) {
    return;
  }
  const detail = await getPerformanceAssessmentTemplate(id);
  options.value.push({ label: detail.name, value: detail.id! });
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return options.value.find((item) => item.value === id)?.label ?? '';
}

watch(modelValue, async (id) => {
  if (id) {
    await ensureSelectedOption(id);
  }
});

/** 初始化 */
onMounted(loadOptions);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :clearable="props.clearable"
    :disabled="props.disabled"
    :placeholder="props.placeholder"
    class="w-full"
    filterable
  >
    <ElOption
      v-for="item in options"
      :key="item.value"
      :label="item.label"
      :value="item.value"
    />
  </ElSelect>
</template>

<script lang="ts" setup>
import type { PmsWorkItemLabelRespVO } from '#/api/pms/pm/workitem/label';

import { onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getWorkItemLabelList } from '#/api/pms/pm/workitem/label';

defineOptions({ name: 'PmsWorkItemLabelSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number[];
    placeholder?: string;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择标签',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number[]];
}>();

const loading = ref(false);
const labelList = ref<PmsWorkItemLabelRespVO[]>([]);

/** 加载工作项标签选项 */
async function getLabelList() {
  loading.value = true;
  try {
    labelList.value = await getWorkItemLabelList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number[]) {
  const ids = (arguments.length > 0 ? value : props.modelValue) ?? [];
  return ids
    .map((id) => labelList.value.find((label) => label.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

/** 初始化 */
onMounted(getLabelList);

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, getLabelList });
</script>

<template>
  <ElSelect
    :clearable="allowClear"
    :disabled="disabled"
    :model-value="modelValue"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
    collapse-tags
    filterable
    multiple
    @update:model-value="emit('update:modelValue', $event as number[])"
  >
    <ElOption
      v-for="label in labelList"
      :key="label.id"
      :label="label.name"
      :value="label.id!"
    />
  </ElSelect>
</template>

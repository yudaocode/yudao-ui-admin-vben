<script lang="ts" setup>
import type { PmsIterationRespVO } from '#/api/pms/pm/iteration';

import { ref, watch } from 'vue';

import { getAllPageItems } from '@vben/utils';

import { Select } from 'ant-design-vue';

import { getIterationPage } from '#/api/pms/pm/iteration';

defineOptions({ name: 'PmsIterationSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number | number[];
    multiple?: boolean;
    placeholder?: string;
    projectId?: number;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    multiple: false,
    placeholder: '请选择迭代',
    projectId: undefined,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined];
}>();

const loading = ref(false);
const iterationList = ref<PmsIterationRespVO[]>([]);

/** 加载项目迭代选项 */
async function getIterationList(projectId: number) {
  loading.value = true;
  try {
    iterationList.value = await getAllPageItems<PmsIterationRespVO>(
      (pageNo, pageSize) => getIterationPage({ pageNo, pageSize, projectId }),
    );
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => iterationList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

watch(
  () => props.projectId,
  async (projectId) => {
    // 未选择项目时不查询，避免后端「项目编号不能为空」报错
    if (!projectId) {
      iterationList.value = [];
      return;
    }
    await getIterationList(projectId);
  },
  { immediate: true },
);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    :allow-clear="allowClear"
    :disabled="disabled"
    :loading="loading"
    :max-tag-count="multiple ? 'responsive' : undefined"
    :mode="multiple ? 'multiple' : undefined"
    :options="
      iterationList
        .filter((iteration) => iteration.id !== undefined)
        .map((iteration) => ({ label: iteration.name, value: iteration.id! }))
    "
    :placeholder="placeholder"
    :value="modelValue"
    class="w-full"
    option-filter-prop="label"
    show-search
    @update:value="
      emit('update:modelValue', $event as number | number[] | undefined)
    "
  />
</template>

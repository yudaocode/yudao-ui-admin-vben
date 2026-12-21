<script lang="ts" setup>
import type { PmsProjectRespVO } from '#/api/pms/pm/project';

import { onMounted, ref } from 'vue';

import { getAllPageItems } from '@vben/utils';

import { ElOption, ElSelect } from 'element-plus';

import { getProjectPage } from '#/api/pms/pm/project';

defineOptions({ name: 'PmsProjectSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '项目筛选',
  },
);

const emit = defineEmits<{
  change: [value?: number];
  'update:modelValue': [value?: number];
}>();

const projectList = ref<PmsProjectRespVO[]>([]); // 当前用户可访问的项目列表
const loading = ref(false);

/** 切换项目 */
function handleChange(value?: number) {
  emit('update:modelValue', value);
  emit('change', value);
}

/** 加载当前用户可访问的项目 */
async function getProjectList() {
  loading.value = true;
  try {
    projectList.value = await getAllPageItems<PmsProjectRespVO>(
      (pageNo, pageSize) => getProjectPage({ pageNo, pageSize }),
    );
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return projectList.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getProjectList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    :clearable="allowClear"
    :disabled="disabled"
    :loading="loading"
    :model-value="modelValue"
    class="w-full"
    filterable
    :placeholder="placeholder"
    @change="handleChange"
  >
    <ElOption
      v-for="project in projectList"
      :key="project.id"
      :label="project.name"
      :value="project.id"
    />
  </ElSelect>
</template>

<script lang="ts" setup>
import type { PmsWorkItemStatusRespVO } from '#/api/pms/pm/workitem/status';

import { computed, ref, watch } from 'vue';

import { Select } from 'ant-design-vue';

import { getWorkItemStatusList } from '#/api/pms/pm/workitem/status';

defineOptions({ name: 'PmsWorkItemStatusSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number;
    options?: PmsWorkItemStatusRespVO[]; // 父级已加载的选项，传入后（含空数组）不再自行查询
    placeholder?: string;
    projectId: number;
    workItemType: number;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    options: undefined,
    placeholder: '请选择状态',
  },
);

const emit = defineEmits<{
  change: [value: number | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const loading = ref(false);
const loadedStatusList = ref<PmsWorkItemStatusRespVO[]>([]); // 组件自行查询的状态
const statusList = computed(() => props.options ?? loadedStatusList.value);

const selectOptions = computed(() =>
  statusList.value.map((status) => ({ label: status.name, value: status.id })),
);

/** 加载工作项状态选项 */
async function getStatusList() {
  if (props.options !== undefined) {
    return;
  }
  loading.value = true;
  try {
    loadedStatusList.value = await getWorkItemStatusList(
      props.projectId,
      props.workItemType,
    );
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return statusList.value.find((item) => item.id === id)?.name ?? '';
}

watch(() => [props.projectId, props.workItemType], getStatusList, {
  immediate: true,
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    :allow-clear="allowClear"
    :disabled="disabled"
    :loading="loading"
    :options="selectOptions"
    :placeholder="placeholder"
    :value="modelValue"
    class="w-full"
    option-filter-prop="label"
    show-search
    @change="emit('change', $event as number | undefined)"
    @update:value="emit('update:modelValue', $event as number | undefined)"
  />
</template>

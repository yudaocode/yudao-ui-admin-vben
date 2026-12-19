<script lang="ts" setup>
import type { PmsWorkItemStatusRespVO } from '#/api/pms/pm/workitem/status';

import { ref, watch } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getWorkItemStatusList } from '#/api/pms/pm/workitem/status';

defineOptions({ name: 'PmsWorkItemStatusSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
    projectId: number;
    workItemType: number;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择状态',
  },
);

const emit = defineEmits<{
  change: [value: number | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const loading = ref(false);
const statusList = ref<PmsWorkItemStatusRespVO[]>([]);

/** 加载工作项状态选项 */
async function getStatusList() {
  loading.value = true;
  try {
    statusList.value = await getWorkItemStatusList(
      props.projectId,
      props.workItemType,
    );
  } finally {
    loading.value = false;
  }
}

watch(() => [props.projectId, props.workItemType], getStatusList, {
  immediate: true,
});
</script>

<template>
  <ElSelect
    :clearable="allowClear"
    :disabled="disabled"
    :model-value="modelValue"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
    filterable
    @change="emit('change', $event as number | undefined)"
    @update:model-value="
      emit('update:modelValue', $event as number | undefined)
    "
  >
    <ElOption
      v-for="status in statusList"
      :key="status.id"
      :label="status.name"
      :value="status.id"
    />
  </ElSelect>
</template>

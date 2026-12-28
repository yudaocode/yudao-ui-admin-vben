<script lang="ts" setup>
import type { FmsSubjectRespVO } from '#/api/fms/config/subject';

import { computed, ref, watch } from 'vue';

import { FMS_SUBJECT_STATUS } from '@vben/constants';
import { parseId } from '@vben/utils';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleSubjectList } from '#/api/fms/config/subject';
import { useFmsStore } from '#/views/fms/store/fms';

defineOptions({ name: 'FmsSubjectSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    filterable?: boolean;
    modelValue?: number;
    options?: FmsSubjectRespVO[];
    placeholder?: string;
  }>(),
  {
    clearable: false,
    disabled: false,
    filterable: true,
    modelValue: undefined,
    options: undefined,
    placeholder: '请选择科目',
  },
);

const emit = defineEmits<{
  change: [value: number | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const fmsStore = useFmsStore();
const accountSetId = computed(() => fmsStore.getAccountSetId);
const loading = ref(false);
const subjectList = ref<FmsSubjectRespVO[]>([]);
const subjectOptions = computed(() =>
  flattenSubjects(props.options || subjectList.value),
);

/** 平铺科目树 */
function flattenSubjects(subjects: FmsSubjectRespVO[]) {
  const result: FmsSubjectRespVO[] = [];
  const walk = (nodes: FmsSubjectRespVO[]) => {
    for (const node of nodes) {
      result.push(node);
      if (node.children?.length) {
        walk(node.children);
      }
    }
  };
  walk(subjects);
  return result;
}

/** 格式化会计科目选项 */
function formatSubjectOption(subject: FmsSubjectRespVO) {
  const indent = '　'.repeat(Math.max((subject.level || 1) - 1, 0));
  const statusLabel =
    subject.status === FMS_SUBJECT_STATUS.DISABLED ? '（已停用）' : '';
  return `${indent}${subject.code} ${subject.name}${statusLabel}`;
}

/** 选中变化 */
function handleChange(value: unknown) {
  const subjectId = parseId(value);
  emit('update:modelValue', subjectId);
  emit('change', subjectId);
}

/** 获得会计科目列表 */
async function getSubjectList() {
  if (props.options) {
    return;
  }
  if (!accountSetId.value) {
    subjectList.value = [];
    return;
  }
  loading.value = true;
  try {
    subjectList.value = await getSimpleSubjectList({
      accountSetId: accountSetId.value,
    });
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  const item = subjectOptions.value.find((option) => option.id === id);
  return item ? formatSubjectOption(item) : '';
}

/** 未传入选项时，监听账套切换并自动加载 */
watch(accountSetId, getSubjectList, { immediate: true });

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    :clearable="clearable"
    :disabled="disabled"
    :filterable="filterable"
    :loading="loading"
    :model-value="modelValue"
    :placeholder="placeholder"
    class="w-full"
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="subject in subjectOptions"
      :key="subject.id"
      :label="formatSubjectOption(subject)"
      :value="subject.id!"
    />
  </ElSelect>
</template>

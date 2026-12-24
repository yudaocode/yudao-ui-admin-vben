<script lang="ts" setup>
import type { PmsProjectMemberRespVO } from '#/api/pms/pm/project/member';

import { computed, ref, watch } from 'vue';

import { Select } from 'ant-design-vue';

import { getProjectMemberList } from '#/api/pms/pm/project/member';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'PmsProjectMemberSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    disableInactive?: boolean; // 是否禁选停用成员，用于保存表单
    modelValue?: number | number[];
    multiple?: boolean;
    placeholder?: string;
    projectId: number;
  }>(),
  {
    allowClear: true,
    disabled: false,
    disableInactive: false,
    modelValue: undefined,
    multiple: false,
    placeholder: '请选择项目成员',
  },
);

const emit = defineEmits<{
  loaded: [memberList: PmsProjectMemberRespVO[]];
  'update:modelValue': [value: number | number[] | undefined];
}>();

const loading = ref(false);
const memberList = ref<PmsProjectMemberRespVO[]>([]);
const memberOptions = computed(() => {
  const options = memberList.value.map((member) => ({
    label: member.nickname,
    status: member.status,
    value: member.userId,
  }));
  if (!props.disableInactive) {
    return options;
  }
  // 多选控件无法移除禁用项，已选的停用成员需保持可取消
  const selectedIds = Array.isArray(props.modelValue) ? props.modelValue : [];
  return buildStatusOptions(options).map((option) => ({
    ...option,
    disabled: option.disabled && !selectedIds.includes(option.value),
  }));
});

/** 查询项目成员选项 */
async function getMemberList() {
  if (!props.projectId) {
    memberList.value = [];
    return;
  }
  loading.value = true;
  try {
    memberList.value = await getProjectMemberList(props.projectId);
    emit('loaded', memberList.value);
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => memberList.value.find((item) => item.userId === id)?.nickname)
    .filter(Boolean)
    .join('、');
}

watch(() => props.projectId, getMemberList, { immediate: true });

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
    :options="memberOptions"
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

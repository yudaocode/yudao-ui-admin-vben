<script lang="ts" setup>
import type { PmsProjectMemberRespVO } from '#/api/pms/pm/project/member';

import { computed, ref, watch } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getProjectMemberList } from '#/api/pms/pm/project/member';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'PmsProjectMemberSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    disableInactive?: boolean; // 是否禁选停用成员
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
const memberOptions = computed<
  (PmsProjectMemberRespVO & { disabled?: boolean })[]
>(() =>
  props.disableInactive
    ? buildStatusOptions(memberList.value)
    : memberList.value,
);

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

/** 判断成员是否禁选，多选时已选的停用成员仍可取消 */
function isMemberDisabled(
  member: PmsProjectMemberRespVO & { disabled?: boolean },
) {
  const selected =
    Array.isArray(props.modelValue) && props.modelValue.includes(member.userId);
  return member.disabled && !selected;
}

watch(() => props.projectId, getMemberList, { immediate: true });

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    :clearable="allowClear"
    :disabled="disabled"
    :model-value="modelValue"
    :collapse-tags="multiple"
    :loading="loading"
    :multiple="multiple"
    :placeholder="placeholder"
    class="w-full"
    collapse-tags-tooltip
    filterable
    @update:model-value="
      emit('update:modelValue', $event as number | number[] | undefined)
    "
  >
    <ElOption
      v-for="member in memberOptions"
      :key="member.userId"
      :disabled="isMemberDisabled(member)"
      :label="member.nickname"
      :value="member.userId"
    />
  </ElSelect>
</template>

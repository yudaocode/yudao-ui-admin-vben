<script lang="ts" setup>
import type { PmsProjectMemberRespVO } from '#/api/pms/pm/project/member';

import { ref, watch } from 'vue';

import { Select } from 'ant-design-vue';

import { getProjectMemberList } from '#/api/pms/pm/project/member';

defineOptions({ name: 'PmsProjectMemberSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number | number[];
    multiple?: boolean;
    placeholder?: string;
    projectId: number;
  }>(),
  {
    allowClear: true,
    disabled: false,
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
    :options="
      memberList.map((member) => ({
        label: member.nickname,
        value: member.userId,
      }))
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

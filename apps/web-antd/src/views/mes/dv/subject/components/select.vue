<script lang="ts" setup>
import type { SelectValue } from 'ant-design-vue/es/select';

import type { MesDvSubjectRespVO } from '#/api/mes/dv/subject';

import { computed, onMounted, ref } from 'vue';

import { CommonStatusEnum } from '@vben/constants';
import { parseId } from '@vben/utils';

import { Select } from 'ant-design-vue';

import { getSimpleSubjectList } from '#/api/mes/dv/subject';

defineOptions({ name: 'DvSubjectSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
    type?: number;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择项目',
    type: undefined,
  },
);
const emit = defineEmits<{
  change: [row?: MesDvSubjectRespVO];
  'update:modelValue': [value?: number];
}>();
const list = ref<MesDvSubjectRespVO[]>([]); // 项目列表
const filteredList = computed(() => {
  // 仅展示启用且类型匹配的项目，避免新建时带出禁用项目
  const result: Array<MesDvSubjectRespVO & { disabled?: boolean }> =
    list.value.filter(
      (item) =>
        item.status === CommonStatusEnum.ENABLE &&
        (!props.type || item.type === props.type),
    );
  // 历史数据可能绑定已禁用或其它类型的项目，补充当前选中项用于回显，并禁止重新选择
  if (
    props.modelValue !== null &&
    props.modelValue !== undefined &&
    !result.some((item) => item.id === props.modelValue)
  ) {
    const current = list.value.find((item) => item.id === props.modelValue);
    if (current) {
      result.push({ ...current, disabled: true });
    }
  }
  return result;
});

/** 加载项目列表 */
async function getList() {
  list.value = await getSimpleSubjectList();
}

/** 处理选择变化 */
function handleChange(value: SelectValue) {
  const subjectId = parseId(value);
  emit('update:modelValue', subjectId);
  emit(
    'change',
    list.value.find((item) => item.id === subjectId),
  );
}

/** 初始化 */
onMounted(getList);
</script>

<template>
  <Select
    :allow-clear="allowClear"
    :disabled="disabled"
    :field-names="{ label: 'name', value: 'id' }"
    :options="filteredList"
    :placeholder="placeholder"
    :value="modelValue"
    class="w-full"
    option-filter-prop="name"
    show-search
    @change="handleChange"
  />
</template>

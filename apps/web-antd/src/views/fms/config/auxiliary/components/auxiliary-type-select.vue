<script lang="ts" setup>
import type { FmsAuxiliaryTypeRespVO } from '#/api/fms/config/auxiliary/type';

import { computed, ref, watch } from 'vue';

import { isIdType, parseId } from '@vben/utils';

import { Select } from 'ant-design-vue';

import { getSimpleAuxiliaryTypeList } from '#/api/fms/config/auxiliary/type';
import { useFmsStore } from '#/views/fms/store/fms';

defineOptions({ name: 'FmsAuxiliaryTypeSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    filterable?: boolean;
    modelValue?: number | number[];
    multiple?: boolean;
    placeholder?: string;
  }>(),
  {
    clearable: true,
    disabled: false,
    filterable: true,
    modelValue: undefined,
    multiple: false,
    placeholder: '请选择辅助核算',
  },
);

const emit = defineEmits<{
  change: [value: number | number[] | undefined];
  loaded: [list: FmsAuxiliaryTypeRespVO[]];
  'update:modelValue': [value: number | number[] | undefined];
}>();

const fmsStore = useFmsStore();
const accountSetId = computed(() => fmsStore.getAccountSetId);
const loading = ref(false);
const auxiliaryTypeList = ref<FmsAuxiliaryTypeRespVO[]>([]);

/** 选中变化 */
function handleChange(value: unknown) {
  if (Array.isArray(value)) {
    const typeIds = value.map((id) => parseId(id)).filter((id) => isIdType(id));
    emit('update:modelValue', typeIds);
    emit('change', typeIds);
    return;
  }
  const typeId = parseId(value);
  emit('update:modelValue', typeId);
  emit('change', typeId);
}

/** 获得辅助核算类别列表 */
async function getAuxiliaryTypeList() {
  if (!accountSetId.value) {
    auxiliaryTypeList.value = [];
    return;
  }
  loading.value = true;
  try {
    auxiliaryTypeList.value = await getSimpleAuxiliaryTypeList(
      accountSetId.value,
    );
    emit('loaded', auxiliaryTypeList.value);
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => auxiliaryTypeList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

watch(accountSetId, getAuxiliaryTypeList, { immediate: true });

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    :allow-clear="clearable"
    :disabled="disabled"
    :loading="loading"
    :max-tag-count="multiple ? 'responsive' : undefined"
    :mode="multiple ? 'multiple' : undefined"
    :options="
      auxiliaryTypeList.map((item) => ({ label: item.name, value: item.id }))
    "
    :placeholder="placeholder"
    :show-search="filterable"
    :value="modelValue"
    class="w-full"
    option-filter-prop="label"
    @change="handleChange"
  />
</template>

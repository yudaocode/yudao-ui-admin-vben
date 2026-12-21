<script lang="ts" setup>
import type { FmsAuxiliaryTypeRespVO } from '#/api/fms/config/auxiliary/type';

import { computed, ref, watch } from 'vue';

import { isIdType, parseId } from '@vben/utils';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleAuxiliaryTypeList } from '#/api/fms/config/auxiliary/type';
import { useFmsStore } from '#/views/fms/store/fms';

defineOptions({ name: 'FmsAuxiliaryTypeSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    modelValue?: number | number[];
    multiple?: boolean;
    placeholder?: string;
    showSearch?: boolean;
  }>(),
  {
    clearable: true,
    disabled: false,
    modelValue: undefined,
    multiple: false,
    placeholder: '请选择辅助核算',
    showSearch: true,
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

const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
});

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
  <ElSelect
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :filterable="showSearch"
    :loading="loading"
    :multiple="multiple"
    :placeholder="placeholder"
    class="w-full"
    collapse-tags
    collapse-tags-tooltip
    @change="handleChange"
  >
    <ElOption
      v-for="item in auxiliaryTypeList"
      :key="item.id"
      :label="item.name"
      :value="item.id"
    />
  </ElSelect>
</template>

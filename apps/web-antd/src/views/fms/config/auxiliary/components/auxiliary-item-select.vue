<script lang="ts" setup>
import type { FmsAuxiliaryItemRespVO } from '#/api/fms/config/auxiliary/item';

import { computed, ref, watch } from 'vue';

import { isIdType, parseId } from '@vben/utils';

import { Select } from 'ant-design-vue';

import { getSimpleAuxiliaryItemList } from '#/api/fms/config/auxiliary/item';
import { buildStatusOptions } from '#/utils/format';
import { useFmsStore } from '#/views/fms/store/fms';

defineOptions({ name: 'FmsAuxiliaryItemSelect' });

const props = withDefaults(
  defineProps<{
    auxiliaryTypeId?: number; // 辅助核算类别编号
    clearable?: boolean;
    disabled?: boolean;
    filterable?: boolean;
    modelValue?: number | number[];
    multiple?: boolean;
    options?: FmsAuxiliaryItemRespVO[]; // 父级已加载的项目，传入后（含空数组）不再自查
    placeholder?: string;
  }>(),
  {
    auxiliaryTypeId: undefined,
    clearable: true,
    disabled: false,
    filterable: true,
    modelValue: undefined,
    multiple: false,
    options: undefined,
    placeholder: '请选择',
  },
);

const emit = defineEmits<{
  change: [item: FmsAuxiliaryItemRespVO | FmsAuxiliaryItemRespVO[] | undefined];
  'update:modelValue': [value: number | number[] | undefined];
}>();

const fmsStore = useFmsStore();
const accountSetId = computed(() => fmsStore.getAccountSetId);
const loading = ref(false);
const loadedList = ref<FmsAuxiliaryItemRespVO[]>([]); // 未传 options 时查询的项目
const auxiliaryItemList = computed(() => props.options ?? loadedList.value);
const auxiliaryItemOptions = computed(() =>
  buildStatusOptions(auxiliaryItemList.value),
); // 下拉选项，停用项置底并禁用

/** 选中变化 */
function handleChange(value: unknown) {
  if (Array.isArray(value)) {
    const itemIds = value.map((id) => parseId(id)).filter((id) => isIdType(id));
    emit('update:modelValue', itemIds);
    emit(
      'change',
      auxiliaryItemList.value.filter((item) => itemIds.includes(item.id)),
    );
    return;
  }
  const itemId = parseId(value);
  emit('update:modelValue', itemId);
  emit(
    'change',
    auxiliaryItemList.value.find((item) => item.id === itemId),
  );
}

/** 获得辅助核算项目列表 */
async function getAuxiliaryItemList() {
  if (props.options) {
    return;
  }
  if (!accountSetId.value || !props.auxiliaryTypeId) {
    loadedList.value = [];
    return;
  }
  loading.value = true;
  try {
    loadedList.value = await getSimpleAuxiliaryItemList(
      accountSetId.value,
      props.auxiliaryTypeId,
    );
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => {
      const item = auxiliaryItemList.value.find((option) => option.id === id);
      return item ? `${item.code} ${item.name}` : '';
    })
    .filter(Boolean)
    .join('、');
}

watch([accountSetId, () => props.auxiliaryTypeId], getAuxiliaryItemList, {
  immediate: true,
});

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
      auxiliaryItemOptions.map((item) => ({
        disabled: item.disabled,
        label: `${item.code} ${item.name}`,
        value: item.id,
      }))
    "
    :placeholder="placeholder"
    :show-search="filterable"
    :value="modelValue"
    class="w-full"
    option-filter-prop="label"
    @change="handleChange"
  >
    <template v-if="$slots.footer" #dropdownRender="{ menuNode }">
      <component :is="menuNode" />
      <slot name="footer"></slot>
    </template>
  </Select>
</template>

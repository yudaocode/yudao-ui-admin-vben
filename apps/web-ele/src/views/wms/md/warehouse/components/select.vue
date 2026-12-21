<script lang="ts" setup>
import type { WmsWarehouseRespVO } from '#/api/wms/md/warehouse';

import { computed, onMounted, ref } from 'vue';

import { parseId } from '@vben/utils';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleWarehouseList } from '#/api/wms/md/warehouse';

defineOptions({ name: 'WmsWarehouseSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    clearable: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择仓库',
  },
);

const emit = defineEmits<{
  change: [warehouse: undefined | WmsWarehouseRespVO];
  'update:modelValue': [value: number | undefined];
}>();

const loading = ref(false);
const warehouseList = ref<WmsWarehouseRespVO[]>([]);

const options = computed(() =>
  warehouseList.value
    .filter((warehouse) => warehouse.id !== undefined)
    .map((warehouse) => ({
      label: warehouse.name,
      value: warehouse.id!,
    })),
);

/** 选中变化 */
function handleChange(value: number | string | undefined) {
  const warehouseId = parseId(value);
  emit('update:modelValue', warehouseId);
  emit(
    'change',
    warehouseList.value.find((warehouse) => warehouse.id === warehouseId),
  );
}

/** 加载仓库选项 */
async function getList() {
  loading.value = true;
  try {
    warehouseList.value = await getSimpleWarehouseList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return warehouseList.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    :clearable="clearable"
    :disabled="disabled"
    :loading="loading"
    :model-value="modelValue"
    :placeholder="placeholder"
    class="w-full"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="option in options"
      :key="option.value"
      :label="option.label"
      :value="option.value"
    />
  </ElSelect>
</template>

<script lang="ts" setup>
import type { MesWmWarehouseAreaRespVO } from '#/api/mes/wm/warehouse/area';

import { computed, ref, useAttrs, watch, watchEffect } from 'vue';

import { Select, Tag, Tooltip } from 'antdv-next';

import { getSimpleWarehouseAreaList } from '#/api/mes/wm/warehouse/area';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'WmWarehouseAreaSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    locationId?: number;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    allowClear: true,
    disabled: false,
    locationId: undefined,
    modelValue: undefined,
    placeholder: '请选择库位',
  },
);

const emit = defineEmits<{
  change: [item: MesWmWarehouseAreaRespVO | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const attrs = useAttrs();
const allList = ref<MesWmWarehouseAreaRespVO[]>([]);
const selectedItem = ref<MesWmWarehouseAreaRespVO>();
const selectOptions = computed(() =>
  buildStatusOptions(allList.value).map((item) => ({
    disabled: item.disabled,
    label: item.name,
    value: item.id,
    raw: item,
  })),
);

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
});

/** 选中变化 */
function handleChange(val: any) {
  const item = allList.value.find((o) => o.id === val);
  selectedItem.value = item;
  emit('change', item);
}

/** 前端过滤（name + code） */
function filterOption(input: string, option: any) {
  const item = option?.raw as MesWmWarehouseAreaRespVO | undefined;
  if (!item) {
    return false;
  }
  const keyword = input.toLowerCase();
  return (
    !!item.name?.toLowerCase().includes(keyword) ||
    !!item.code?.toLowerCase().includes(keyword)
  );
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return allList.value.find((item) => item.id === id)?.name ?? '';
}

watch(
  () => props.modelValue,
  (val) => {
    if (val === null || val === undefined) {
      selectedItem.value = undefined;
      return;
    }
    if (selectedItem.value?.id !== val && allList.value.length > 0) {
      selectedItem.value = allList.value.find((o) => o.id === val);
    }
  },
);

watchEffect(async () => {
  allList.value = await getSimpleWarehouseAreaList(props.locationId);
  if (props.modelValue !== null && props.modelValue !== undefined) {
    selectedItem.value = allList.value.find((o) => o.id === props.modelValue);
  }
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Tooltip :mouse-enter-delay="0.5" :open="selectedItem ? undefined : false">
    <template #title>
      <div v-if="selectedItem" class="leading-6">
        <div>编码：{{ selectedItem.code }}</div>
        <div>名称：{{ selectedItem.name }}</div>
        <div>所属仓库：{{ selectedItem.warehouseName }}</div>
        <div>所属库区：{{ selectedItem.locationName }}</div>
      </div>
    </template>
    <Select
      v-bind="attrs"
      v-model:value="selectValue"
      :allow-clear="allowClear"
      class="!w-full"
      :disabled="disabled"
      :filter-option="filterOption"
      :placeholder="placeholder"
      show-search
      :options="selectOptions"
      @change="handleChange"
    >
      <template #optionRender="{ option }">
        <div class="flex items-center gap-2">
          <span>{{ option.data.raw.name }}</span>
          <Tag v-if="option.data.raw.code" color="blue">
            编号: {{ option.data.raw.code }}
          </Tag>
        </div>
      </template>
    </Select>
  </Tooltip>
</template>

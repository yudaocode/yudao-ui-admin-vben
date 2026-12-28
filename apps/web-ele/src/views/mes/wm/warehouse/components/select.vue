<script lang="ts" setup>
import type { MesWmWarehouseRespVO } from '#/api/mes/wm/warehouse';

import { computed, onMounted, ref, useAttrs, watch } from 'vue';

import { ElOption, ElSelect, ElTag, ElTooltip } from 'element-plus';

import { getSimpleWarehouseList } from '#/api/mes/wm/warehouse';

defineOptions({ name: 'WmWarehouseSelect', inheritAttrs: false });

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
  change: [item: MesWmWarehouseRespVO | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const attrs = useAttrs();
const allList = ref<MesWmWarehouseRespVO[]>([]);
const filteredList = ref<MesWmWarehouseRespVO[]>([]);
const selectedItem = ref<MesWmWarehouseRespVO>(); // 当前选中的仓库对象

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
function filterMethod(query: string) {
  const keyword = query.toLowerCase();
  filteredList.value = query
    ? allList.value.filter(
        (item) =>
          !!item.name?.toLowerCase().includes(keyword) ||
          !!item.code?.toLowerCase().includes(keyword),
      )
    : allList.value;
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

/** 初始化 */
onMounted(async () => {
  allList.value = await getSimpleWarehouseList();
  filteredList.value = allList.value;
  if (props.modelValue !== null && props.modelValue !== undefined) {
    selectedItem.value = allList.value.find((o) => o.id === props.modelValue);
  }
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElTooltip :disabled="!selectedItem" placement="top" :show-after="500">
    <template #content>
      <div v-if="selectedItem" class="leading-6">
        <div>编码：{{ selectedItem.code }}</div>
        <div>名称：{{ selectedItem.name }}</div>
        <div>地址：{{ selectedItem.address }}</div>
      </div>
    </template>
    <ElSelect
      v-bind="attrs"
      v-model="selectValue"
      class="!w-full"
      :clearable="clearable"
      :disabled="disabled"
      filterable
      :filter-method="filterMethod"
      :placeholder="placeholder"
      @change="handleChange"
    >
      <ElOption
        v-for="item in filteredList"
        :key="item.id"
        :label="item.name"
        :value="item.id!"
      >
        <div class="flex items-center gap-2">
          <span>{{ item.name }}</span>
          <ElTag v-if="item.code" size="small" type="info">
            编号: {{ item.code }}
          </ElTag>
        </div>
      </ElOption>
    </ElSelect>
  </ElTooltip>
</template>

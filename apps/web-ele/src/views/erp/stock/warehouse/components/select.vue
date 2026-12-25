<!-- 仓库选择器：停用仓库置底且不可选，父级已加载列表时通过 options 共用 -->
<script lang="ts" setup>
import type { ErpWarehouseRespVO } from '#/api/erp/stock/warehouse';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleWarehouseList } from '#/api/erp/stock/warehouse';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'ErpWarehouseSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    options?: (ErpWarehouseRespVO & { disabled?: boolean })[]; // 父级已加载的仓库列表，传入（含空数组）时原样使用，不再自行请求
    placeholder?: string;
    status?: number; // 只查询该状态的仓库，参见 CommonStatusEnum 枚举；不传时查询全部
  }>(),
  {
    options: undefined,
    placeholder: '请选择仓库',
    status: undefined,
  },
);

const modelValue = defineModel<number>(); // 仓库编号

const warehouseList = ref<(ErpWarehouseRespVO & { disabled?: boolean })[]>([]);
const warehouseOptions = computed(() => props.options ?? warehouseList.value);

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return warehouseOptions.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return;
  }
  warehouseList.value = buildStatusOptions(
    await getSimpleWarehouseList(props.status),
  );
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :placeholder="placeholder"
    filterable
  >
    <ElOption
      v-for="item in warehouseOptions"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>

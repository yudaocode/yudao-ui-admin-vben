<!-- ERP 供应商选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleSupplierList } from '#/api/erp/purchase/supplier';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'ErpSupplierSelect', inheritAttrs: false });

const props = defineProps<{
  status?: number; // 只查询该状态的供应商，参见 CommonStatusEnum 枚举；不传时查询全部
}>();

const modelValue = defineModel<number>(); // 供应商编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载供应商选项 */
async function loadSupplierOptions() {
  return buildStatusOptions(await getSimpleSupplierList(props.status));
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  const options = apiSelectRef.value?.getOptions() ?? [];
  return options.find((option) => option.value === id)?.label ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="loadSupplierOptions"
    label-field="name"
    value-field="id"
  />
</template>

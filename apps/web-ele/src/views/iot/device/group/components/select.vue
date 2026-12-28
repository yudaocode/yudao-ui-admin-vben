<!-- IoT 设备分组选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleDeviceGroupList } from '#/api/iot/device/group';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'IotDeviceGroupSelect', inheritAttrs: false });

const props = defineProps<{
  status?: number; // 只查询该状态的设备分组，参见 CommonStatusEnum 枚举；不传时查询全部
}>();

const modelValue = defineModel<number | number[]>(); // 设备分组编号，多选时是数组

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载设备分组选项 */
async function loadDeviceGroupOptions() {
  return buildStatusOptions(await getSimpleDeviceGroupList(props.status));
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value;
  const options = apiSelectRef.value?.getOptions() ?? [];
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => options.find((option) => option.value === id)?.label)
    .filter(Boolean)
    .join('、');
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="loadDeviceGroupOptions"
    label-field="name"
    value-field="id"
  />
</template>

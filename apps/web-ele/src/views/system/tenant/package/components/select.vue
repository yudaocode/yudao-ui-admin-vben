<!-- 租户套餐选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleTenantPackageList } from '#/api/system/tenant/package';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'SystemTenantPackageSelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 租户套餐编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载租户套餐选项 */
async function loadTenantPackageOptions() {
  return buildStatusOptions(await getSimpleTenantPackageList());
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
    :api="loadTenantPackageOptions"
    label-field="name"
    value-field="id"
  />
</template>

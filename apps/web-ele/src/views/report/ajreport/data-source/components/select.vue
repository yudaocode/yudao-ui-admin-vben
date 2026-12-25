<!-- AJ 报表数据源选择器：选中值为数据源编码 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import type { AjDataSourceRespVO } from '#/api/report/ajreport/data-source';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleDataSourceList } from '#/api/report/ajreport/data-source';

defineOptions({ name: 'AjDataSourceSelect', inheritAttrs: false });

defineProps<{
  options?: AjDataSourceRespVO[]; // 父级已加载的数据源列表，传入后（含空数组）不再自查
}>();

const modelValue = defineModel<string>(); // 数据源编码

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载数据源选项 */
async function loadDataSourceOptions() {
  return await getSimpleDataSourceList();
}

/** 获取选项名称 */
function getDataSourceLabel(dataSource: AjDataSourceRespVO) {
  return `${dataSource.name}[${dataSource.code}]`;
}

/** 格式化选中值 */
function format(value?: string) {
  const id = arguments.length > 0 ? value : modelValue.value;
  const options = apiSelectRef.value?.getOptions() ?? [];
  return String(options.find((option) => option.value === id)?.label ?? '');
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="options ? undefined : loadDataSourceOptions"
    :label-fn="getDataSourceLabel"
    :options="options"
    value-field="code"
  />
</template>

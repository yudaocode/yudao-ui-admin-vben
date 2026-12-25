<!-- 数据源配置选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getDataSourceConfigList } from '#/api/infra/data-source-config';

defineOptions({ name: 'InfraDataSourceConfigSelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 数据源编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载数据源选项 */
async function loadDataSourceConfigOptions() {
  return await getDataSourceConfigList();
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
    :api="loadDataSourceConfigOptions"
    label-field="name"
    value-field="id"
  />
</template>

<!-- BPM 流程分类选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleCategoryList } from '#/api/bpm/category';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'BpmCategorySelect', inheritAttrs: false });

const props = defineProps<{
  status?: number; // 只查询该状态的流程分类，参见 CommonStatusEnum 枚举；不传时查询全部
}>();

const modelValue = defineModel<string>(); // 流程分类标志

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载流程分类选项 */
async function loadCategoryOptions() {
  return buildStatusOptions(await getSimpleCategoryList(props.status));
}

/** 格式化选中值 */
function format(value?: string) {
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
    :api="loadCategoryOptions"
    label-field="name"
    value-field="code"
  />
</template>

<!-- 系统岗位选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimplePostList } from '#/api/system/post';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'PostSelect', inheritAttrs: false });

const modelValue = defineModel<number | number[]>(); // 岗位编号，多选时是数组

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载岗位选项 */
async function loadPostOptions() {
  return buildStatusOptions(await getSimplePostList());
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
    :api="loadPostOptions"
    label-field="name"
    value-field="id"
  />
</template>

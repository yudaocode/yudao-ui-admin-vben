<!-- 会员标签选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleTagList } from '#/api/member/tag';

defineOptions({ name: 'MemberTagSelect', inheritAttrs: false });

const modelValue = defineModel<number | number[]>(); // 会员标签编号，多选时是数组

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();
const reloadCount = ref(0); // 重新加载的次数，变化后由 ApiSelect 重新查询

/** 加载会员标签选项 */
async function loadTagOptions() {
  return await getSimpleTagList();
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

/** 重新加载选项，用于新增标签后刷新 */
function reload() {
  reloadCount.value++;
}

/** 供父组件获取选项的显示文本、刷新选项 */
defineExpose({ format, reload });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="loadTagOptions"
    :params="{ reloadCount }"
    label-field="name"
    value-field="id"
  />
</template>

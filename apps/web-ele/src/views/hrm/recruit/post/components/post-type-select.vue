<!-- HRM 招聘职位类型选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';
import { handleTree, traverseTreeValues } from '@vben/utils';

import { getRecruitPostTypeList } from '#/api/hrm/recruit/post/type';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'HrmRecruitPostTypeSelect', inheritAttrs: false });

const modelValue = defineModel<number>(); // 职位类型编号

const ApiTreeSelect = globalShareState.getComponents().ApiTreeSelect; // 当前应用注册的 ApiTreeSelect
const apiTreeSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载职位类型选项 */
async function loadRecruitPostTypeOptions() {
  return handleTree(buildStatusOptions(await getRecruitPostTypeList()));
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  const options = traverseTreeValues(
    apiTreeSelectRef.value?.getOptions() ?? [],
    (node) => node,
  );
  return options.find((option) => option.value === id)?.label ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiTreeSelect
    ref="apiTreeSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="loadRecruitPostTypeOptions"
    children-field="children"
    label-field="name"
    value-field="id"
  />
</template>

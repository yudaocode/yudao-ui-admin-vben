<!-- 系统部门选择器：树形下拉，支持单选、多选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import type { DeptSimpleRespVO } from '#/api/system/dept';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';
import { handleTree, traverseTreeValues } from '@vben/utils';

import { getDeptList, getSimpleDeptList } from '#/api/system/dept';

defineOptions({ name: 'DeptSelect', inheritAttrs: false });

const props = defineProps<{
  includeDisabled?: boolean; // 是否包含停用部门，需要部门查询权限；默认只有启用部门
  options?: DeptSimpleRespVO[]; // 父级已加载的部门树，传入后（含空数组）不再自查
}>();

const modelValue = defineModel<number | number[]>(); // 部门编号，多选时是数组

const ApiTreeSelect = globalShareState.getComponents().ApiTreeSelect; // 当前应用注册的 ApiTreeSelect
const apiTreeSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载部门选项 */
async function loadDeptOptions() {
  return handleTree(
    props.includeDisabled ? await getDeptList() : await getSimpleDeptList(),
  );
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value;
  const options = traverseTreeValues(
    apiTreeSelectRef.value?.getOptions() ?? [],
    (node) => node,
  );
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => options.find((option) => option.value === id)?.label)
    .filter(Boolean)
    .join('、');
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiTreeSelect
    ref="apiTreeSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="options ? undefined : loadDeptOptions"
    :options="options"
    children-field="children"
    label-field="name"
    value-field="id"
  />
</template>

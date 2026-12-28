<!-- 系统角色选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleRoleList } from '#/api/system/role';

defineOptions({ name: 'RoleSelect', inheritAttrs: false });

const modelValue = defineModel<number | number[]>(); // 角色编号，多选时是数组

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载角色选项 */
async function loadRoleOptions() {
  return await getSimpleRoleList();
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
    :api="loadRoleOptions"
    label-field="name"
    value-field="id"
  />
</template>

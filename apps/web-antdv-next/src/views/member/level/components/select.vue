<!-- 会员等级选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleLevelList } from '#/api/member/level';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'MemberLevelSelect', inheritAttrs: false });

const props = defineProps<{
  status?: number; // 只查询该状态的会员等级，参见 CommonStatusEnum 枚举；不传时查询全部
}>();

const modelValue = defineModel<number>(); // 会员等级编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载会员等级选项 */
async function loadLevelOptions() {
  return buildStatusOptions(await getSimpleLevelList(props.status));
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
    :api="loadLevelOptions"
    label-field="name"
    value-field="id"
  />
</template>

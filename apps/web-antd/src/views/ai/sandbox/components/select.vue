<!-- AI 沙箱配置选择器：默认全部配置，含已停用 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import {
  getSimpleSandboxConfigList,
  getUsableSandboxConfigSimpleList,
} from '#/api/ai/sandbox';

defineOptions({ name: 'AiSandboxConfigSelect', inheritAttrs: false });

const props = defineProps<{
  usable?: boolean; // 是否只列出当前用户可用的配置
}>();

const modelValue = defineModel<number>(); // 沙箱配置编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载沙箱配置选项 */
async function loadSandboxConfigOptions() {
  return await (props.usable
    ? getUsableSandboxConfigSimpleList()
    : getSimpleSandboxConfigList());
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
    :api="loadSandboxConfigOptions"
    label-field="name"
    value-field="id"
  />
</template>

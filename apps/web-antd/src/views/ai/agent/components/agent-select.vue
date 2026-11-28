<script lang="ts" setup>
import type { AiAgentApi } from '#/api/ai/agent';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getAgentAdminSimpleList } from '#/api/ai/agent';

/** AI Agent 选择器：控制台使用，列出同租户全部 Agent */
defineOptions({ name: 'AiAgentSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    placeholder?: string;
    status?: number; // 状态，为空时不过滤
  }>(),
  {
    placeholder: '请选择 Agent',
    status: undefined,
  },
);

const modelValue = defineModel<number | number[]>(); // 选中的 Agent 编号

const list = ref<Pick<AiAgentApi.Agent, 'avatar' | 'id' | 'name'>[]>([]); // Agent 列表
const options = computed(() =>
  list.value.map((item) => ({ label: item.name, value: item.id! })),
);

/** 按名称过滤 */
function filterOption(input: string, option: any) {
  return String(option?.label ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

/** 初始化 */
onMounted(async () => {
  list.value = await getAgentAdminSimpleList(props.status);
});
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :placeholder="placeholder"
    :options="options"
    :filter-option="filterOption"
    show-search
  />
</template>

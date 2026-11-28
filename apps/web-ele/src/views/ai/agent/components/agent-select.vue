<script lang="ts" setup>
import type { AiAgentApi } from '#/api/ai/agent';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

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

/** 初始化 */
onMounted(async () => {
  list.value = await getAgentAdminSimpleList(props.status);
});
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :placeholder="placeholder"
    filterable
  >
    <ElOption
      v-for="item in options"
      :key="item.value"
      :label="item.label"
      :value="item.value"
    />
  </ElSelect>
</template>

<!-- AI Agent 选择器：默认是当前用户可用的（本人的，或已公开且启用的），控制台可选全部 -->
<script lang="ts" setup>
import type { AiAgentRespVO } from '#/api/ai/agent';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getAgentAdminSimpleList, getSimpleAgentList } from '#/api/ai/agent';

defineOptions({ name: 'AiAgentSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    admin?: boolean; // 是否控制台使用：是，全部 Agent；否，当前用户可用的 Agent
    placeholder?: string;
  }>(),
  {
    admin: false,
    placeholder: '请选择 Agent',
  },
);

const modelValue = defineModel<number | number[]>(); // 选中的 Agent 编号

const loading = ref(false);
const list = ref<Pick<AiAgentRespVO, 'id' | 'name'>[]>([]);
const options = computed(() =>
  list.value.map((item) => ({ label: item.name, value: item.id })),
);

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => list.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

/** 初始化 */
onMounted(async () => {
  loading.value = true;
  try {
    list.value = await (props.admin
      ? getAgentAdminSimpleList()
      : getSimpleAgentList());
  } finally {
    loading.value = false;
  }
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :loading="loading"
    :options="options"
    :placeholder="placeholder"
    class="w-full"
    show-search
    option-filter-prop="label"
  />
</template>

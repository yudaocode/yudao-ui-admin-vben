<!-- AI MCP 选择器：当前用户可用的（本人的，或已公开且启用的） -->
<script lang="ts" setup>
import type { AiMcpRespVO } from '#/api/ai/mcp';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleMcpList } from '#/api/ai/mcp';

defineOptions({ name: 'AiMcpSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    options?: Pick<AiMcpRespVO, 'id' | 'name'>[]; // 父级已加载的 MCP，传入后（含空数组）不再自查
    placeholder?: string;
  }>(),
  {
    options: undefined,
    placeholder: '请选择 MCP',
  },
);

const modelValue = defineModel<number | number[]>(); // 选中的 MCP 编号

const loadedList = ref<Pick<AiMcpRespVO, 'id' | 'name'>[]>([]); // 未传 options 时查询的 MCP
const list = computed(() => props.options ?? loadedList.value);
const selectOptions = computed(() =>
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
  if (props.options) {
    return;
  }
  loadedList.value = await getSimpleMcpList();
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :options="selectOptions"
    :placeholder="placeholder"
    class="w-full"
    show-search
    option-filter-prop="label"
  />
</template>

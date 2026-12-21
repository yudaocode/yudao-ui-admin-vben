<!-- AI 工作流选择器：当前用户可以正式运行的（启用、已发布，且本人的或已公开的） -->
<script lang="ts" setup>
import type { AiWorkflowRespVO } from '#/api/ai/workflow';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleWorkflowList } from '#/api/ai/workflow';

defineOptions({ name: 'AiWorkflowSelect', inheritAttrs: false });

withDefaults(
  defineProps<{
    placeholder?: string;
  }>(),
  {
    placeholder: '请选择工作流',
  },
);

const modelValue = defineModel<number | number[]>(); // 选中的工作流编号

const list = ref<Pick<AiWorkflowRespVO, 'id' | 'name' | 'version'>[]>([]); // 工作流列表
const options = computed(() =>
  list.value.map((item) => ({
    label: `${item.name} v${item.version}`,
    value: item.id,
  })),
); // 下拉选项：名称后带线上版本号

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
  list.value = await getSimpleWorkflowList();
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :options="options"
    :placeholder="placeholder"
    class="w-full"
    show-search
    option-filter-prop="label"
  />
</template>

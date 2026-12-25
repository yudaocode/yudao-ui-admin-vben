<!-- AI 消息渠道选择器：当前用户可用的渠道（自己的、已启用的） -->
<script lang="ts" setup>
import type { AiChannelRespVO } from '#/api/ai/channel';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleChannelList } from '#/api/ai/channel';

defineOptions({ name: 'AiChannelSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    options?: Pick<AiChannelRespVO, 'id' | 'name'>[]; // 父级已加载的渠道，传入后（含空数组）不再自查
    placeholder?: string;
  }>(),
  {
    options: undefined,
    placeholder: '请选择消息渠道',
  },
);

const modelValue = defineModel<number>();

const loadedList = ref<AiChannelRespVO[]>([]); // 未传 options 时查询的消息渠道
const list = computed(() => props.options ?? loadedList.value);

/** 按渠道名称过滤 */
function filterOption(input: string, option: any) {
  return String(option?.name ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return list.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return;
  }
  loadedList.value = await getSimpleChannelList();
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :placeholder="placeholder"
    :options="list"
    :field-names="{ label: 'name', value: 'id' }"
    class="w-full"
    :filter-option="filterOption"
    show-search
  />
</template>

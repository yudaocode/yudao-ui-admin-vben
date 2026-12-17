<!-- AI 消息渠道选择器：当前用户可用的渠道（自己的、已启用的） -->
<script lang="ts" setup>
import type { AiChannelRespVO } from '#/api/ai1/channel';

import { onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleChannelList } from '#/api/ai1/channel';

defineOptions({ name: 'AiChannelSelect', inheritAttrs: false });

withDefaults(
  defineProps<{
    placeholder?: string;
  }>(),
  {
    placeholder: '请选择消息渠道',
  },
);

const modelValue = defineModel<number>();

const list = ref<AiChannelRespVO[]>([]); // 当前用户可用的消息渠道

/** 按渠道名称过滤 */
function filterOption(input: string, option: any) {
  return String(option?.name ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleChannelList();
});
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

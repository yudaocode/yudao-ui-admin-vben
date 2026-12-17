<!-- AI 消息渠道选择器：当前用户可用的渠道（自己的、已启用的） -->
<script lang="ts" setup>
import type { AiChannelRespVO } from '#/api/ai1/channel';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'antdv-next';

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
const options = computed(() =>
  list.value.map((item) => ({ label: item.name, value: item.id })),
);

/** 按渠道名称过滤 */
function filterOption(input: string, option: any) {
  return String(option?.label ?? '')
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
    :options="options"
    :show-search="{ filterOption }"
    class="w-full"
  />
</template>

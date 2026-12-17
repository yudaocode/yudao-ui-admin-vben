<!-- AI 消息渠道选择器：当前用户可用的渠道（自己的、已启用的） -->
<script lang="ts" setup>
import type { AiChannelRespVO } from '#/api/ai1/channel';

import { onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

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

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleChannelList();
});
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :placeholder="placeholder"
    class="w-full"
    filterable
  >
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id"
    />
  </ElSelect>
</template>

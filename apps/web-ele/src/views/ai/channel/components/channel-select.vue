<!-- AI 消息渠道选择器：当前用户可用的渠道（自己的、已启用的） -->
<script lang="ts" setup>
import type { AiChannelRespVO } from '#/api/ai/channel';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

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

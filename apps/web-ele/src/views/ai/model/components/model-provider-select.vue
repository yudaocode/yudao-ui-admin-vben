<!-- AI 模型供应商选择器 -->
<script lang="ts" setup>
import type { AiModelProviderRespVO } from '#/api/ai/model/provider';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleModelProviderList } from '#/api/ai/model/provider';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'AiModelProviderSelect', inheritAttrs: false });

withDefaults(defineProps<{ placeholder?: string }>(), {
  placeholder: '请选择模型供应商',
});

const modelValue = defineModel<number>(); // 选中的供应商编号

const list = ref<AiModelProviderRespVO[]>([]);
const options = computed(() =>
  buildStatusOptions(list.value).map((item) => ({
    label: item.name,
    value: item.id!,
    disabled: item.disabled,
  })),
);

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return list.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleModelProviderList();
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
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
      :disabled="item.disabled"
    />
  </ElSelect>
</template>

<!-- AI 工具选择器：当前用户可用的（本人的，或已公开且启用的） -->
<script lang="ts" setup>
import type { AiToolRespVO } from '#/api/ai/tool';

import { onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleToolList } from '#/api/ai/tool';

defineOptions({ name: 'AiToolSelect', inheritAttrs: false });

withDefaults(
  defineProps<{
    multiple?: boolean; // 是否多选
    placeholder?: string;
  }>(),
  {
    multiple: false,
    placeholder: '请选择工具',
  },
);

const modelValue = defineModel<number | number[]>(); // 选中的工具编号，多选时为数组

const list = ref<AiToolRespVO[]>([]);

/** 加载工具列表 */
async function getList() {
  list.value = await getSimpleToolList();
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => list.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

/** 初始化 */
onMounted(getList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :multiple="multiple"
    :placeholder="placeholder"
    filterable
  >
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id"
    >
      <span>{{ item.name }}</span>
      <span class="ml-2 text-xs text-muted-foreground">{{ item.code }}</span>
    </ElOption>
  </ElSelect>
</template>

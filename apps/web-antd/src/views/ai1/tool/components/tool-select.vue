<script lang="ts" setup>
import type { AiToolRespVO } from '#/api/ai1/tool';

import { onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleToolList } from '#/api/ai1/tool';

/** AI 工具选择器：当前用户可用的（本人的，或已公开且启用的） */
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

/** 按工具名称、标识过滤 */
function filterOption(input: string, option: any) {
  const tool = list.value.find((item) => item.id === option?.value);
  const keyword = input.toLowerCase();
  return [tool?.name, tool?.code].some((text) =>
    String(text ?? '')
      .toLowerCase()
      .includes(keyword),
  );
}

/** 初始化 */
onMounted(getList);
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :mode="multiple ? 'multiple' : undefined"
    :placeholder="placeholder"
    :filter-option="filterOption"
    option-label-prop="label"
    show-search
  >
    <Select.Option
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id"
    >
      <span>{{ item.name }}</span>
      <span class="ml-2 text-xs text-muted-foreground">{{ item.code }}</span>
    </Select.Option>
  </Select>
</template>

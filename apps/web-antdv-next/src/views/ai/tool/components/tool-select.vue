<!-- AI 工具选择器：当前用户可用的（本人的，或已公开且启用的） -->
<script lang="ts" setup>
import type { AiToolRespVO } from '#/api/ai/tool';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'antdv-next';

import { getSimpleToolList } from '#/api/ai/tool';

defineOptions({ name: 'AiToolSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    multiple?: boolean; // 是否多选
    options?: ToolOption[]; // 父级已加载的工具，传入后（含空数组）不再自查
    placeholder?: string;
  }>(),
  {
    multiple: false,
    options: undefined,
    placeholder: '请选择工具',
  },
);

/** 工具选项 */
type ToolOption = AiToolRespVO & { disabled?: boolean };

const modelValue = defineModel<number | number[]>(); // 选中的工具编号，多选时为数组

const loadedList = ref<ToolOption[]>([]); // 未传 options 时查询的工具
const list = computed(() => props.options ?? loadedList.value);
const selectOptions = computed(() =>
  list.value.map((item) => ({
    label: item.name,
    value: item.id,
    disabled: item.disabled,
    item,
  })),
); // 下拉选项：optionRender 通过 item 读取工具标识

/** 加载工具列表 */
async function getList() {
  if (props.options) {
    return;
  }
  loadedList.value = await getSimpleToolList();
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
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :mode="multiple ? 'multiple' : undefined"
    :placeholder="placeholder"
    :options="selectOptions"
    :show-search="{ filterOption }"
  >
    <template #optionRender="{ option }">
      <span>{{ option.data.item.name }}</span>
      <span class="ml-2 text-xs text-muted-foreground">
        {{ option.data.item.code }}
      </span>
    </template>
  </Select>
</template>

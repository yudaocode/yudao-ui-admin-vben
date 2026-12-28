<!-- AI Hook 选择器：多选，只列出已开启的 Hook；选择顺序就是执行顺序 -->
<script lang="ts" setup>
import type { AiHookRespVO } from '#/api/ai/hook';

import { computed, onMounted, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';

import { Select } from 'antdv-next';

import { getSimpleHookList } from '#/api/ai/hook';
import { DictTag } from '#/components/dict-tag';

defineOptions({ name: 'AiHookSelect', inheritAttrs: false });

withDefaults(
  defineProps<{
    placeholder?: string;
  }>(),
  {
    placeholder: '请选择 Hook',
  },
);

const modelValue = defineModel<number[]>(); // 选中的 Hook 编号，按执行顺序

const loaded = ref(false); // 是否已加载列表：加载前不判断已选的 Hook 是否可用
const list = ref<AiHookRespVO[]>([]);
const options = computed(() => [
  ...list.value.map((item) => ({
    label: item.name,
    value: item.id,
    item: item as AiHookRespVO | undefined,
  })),
  ...(loaded.value ? (modelValue.value ?? []) : [])
    .filter((id) => !list.value.some((item) => item.id === id))
    .map((id) => ({
      label: `Hook #${id}（已停用或已删除）`,
      value: id,
      item: undefined,
    })),
]); // 下拉选项：末尾是已选用、但已停用或已删除的 Hook，保留选择，运行时跳过

/** 加载 Hook 列表 */
async function getList() {
  list.value = await getSimpleHookList();
  loaded.value = true;
}

/** 按 Hook 名称过滤 */
function filterOption(input: string, option: any) {
  return String(option?.label ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

/** 格式化选中值 */
function format(value?: number[]) {
  const ids = (arguments.length > 0 ? value : modelValue.value) ?? [];
  return ids
    .map((id) => {
      const name = list.value.find((item) => item.id === id)?.name;
      return name ?? (loaded.value ? `Hook #${id}（已停用或已删除）` : '');
    })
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
    mode="multiple"
    :placeholder="placeholder"
    :options="options"
    :show-search="{ filterOption }"
  >
    <template #optionRender="{ option }">
      <div
        v-if="option.data.item"
        class="flex items-center justify-between gap-2"
      >
        <span class="truncate">{{ option.data.item.name }}</span>
        <DictTag
          :type="DICT_TYPE.AI_SCRIPT_TYPE"
          :value="option.data.item.type"
        />
      </div>
      <span v-else>{{ option.label }}</span>
    </template>
  </Select>
</template>

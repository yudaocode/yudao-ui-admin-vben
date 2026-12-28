<!-- AI Hook 选择器：多选，只列出已开启的 Hook；选择顺序就是执行顺序 -->
<script lang="ts" setup>
import type { AiHookRespVO } from '#/api/ai/hook';

import { computed, onMounted, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';

import { Select } from 'ant-design-vue';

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
const unavailableIds = computed(() =>
  loaded.value
    ? (modelValue.value ?? []).filter(
        (id) => !list.value.some((item) => item.id === id),
      )
    : [],
); // 已选用、但已停用或已删除的 Hook：保留选择，运行时跳过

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
    :filter-option="filterOption"
    option-label-prop="label"
  >
    <Select.Option
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id"
    >
      <div class="flex items-center justify-between gap-2">
        <span class="truncate">{{ item.name }}</span>
        <DictTag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="item.type" />
      </div>
    </Select.Option>
    <Select.Option
      v-for="id in unavailableIds"
      :key="id"
      :label="`Hook #${id}（已停用或已删除）`"
      :value="id"
    >
      Hook #{{ id }}（已停用或已删除）
    </Select.Option>
  </Select>
</template>

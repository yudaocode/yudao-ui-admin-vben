<!-- AI 敏感词配置选择器：只列出已开启的配置 -->
<script lang="ts" setup>
import type { AiSensitiveWordConfigRespVO } from '#/api/ai/safety';

import { computed, onMounted, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';

import { Select } from 'antdv-next';

import { getSimpleSensitiveWordConfigList } from '#/api/ai/safety';
import { DictTag } from '#/components/dict-tag';

defineOptions({ name: 'AiSensitiveWordConfigSelect', inheritAttrs: false });

withDefaults(
  defineProps<{
    placeholder?: string;
  }>(),
  {
    placeholder: '请选择敏感词配置',
  },
);

const modelValue = defineModel<number>(); // 选中的敏感词配置编号

const list = ref<AiSensitiveWordConfigRespVO[]>([]); // 已开启的敏感词配置，不含敏感词
const options = computed(() =>
  list.value.map((item) => ({ label: item.name, value: item.id, item })),
); // 下拉选项：optionRender 通过 item 读取分类、命中动作

/** 加载敏感词配置列表 */
async function getList() {
  list.value = await getSimpleSensitiveWordConfigList();
}

/** 按配置名称过滤 */
function filterOption(input: string, option: any) {
  return String(option?.label ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return list.value.find((item) => item.id === id)?.name ?? '';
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
    :placeholder="placeholder"
    :options="options"
    :show-search="{ filterOption }"
  >
    <template #optionRender="{ option }">
      <div class="flex items-center justify-between gap-2">
        <span class="truncate">{{ option.data.item.name }}</span>
        <div class="flex shrink-0 gap-1">
          <DictTag
            :type="DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY"
            :value="option.data.item.category"
          />
          <DictTag
            :type="DICT_TYPE.AI_SENSITIVE_WORD_ACTION"
            :value="option.data.item.action"
          />
        </div>
      </div>
    </template>
  </Select>
</template>

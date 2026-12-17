<script lang="ts" setup>
import type { AiSensitiveWordConfigRespVO } from '#/api/ai1/safety';

import { onMounted, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';

import { Select } from 'ant-design-vue';

import { getSimpleSensitiveWordConfigList } from '#/api/ai1/safety';
import { DictTag } from '#/components/dict-tag';

/** AI 敏感词配置选择器：只列出已开启的配置 */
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

/** 初始化 */
onMounted(getList);
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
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
      <div class="flex items-center justify-between gap-2">
        <span class="truncate">{{ item.name }}</span>
        <div class="flex shrink-0 gap-1">
          <DictTag
            :type="DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY"
            :value="item.category"
          />
          <DictTag
            :type="DICT_TYPE.AI_SENSITIVE_WORD_ACTION"
            :value="item.action"
          />
        </div>
      </div>
    </Select.Option>
  </Select>
</template>

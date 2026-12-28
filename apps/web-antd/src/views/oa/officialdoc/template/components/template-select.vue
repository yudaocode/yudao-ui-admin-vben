<script lang="ts" setup>
import type { OaOfficialDocTemplateRespVO } from '#/api/oa/officialdoc/template';

import { onMounted, ref } from 'vue';

import { parseId } from '@vben/utils';

import { Select } from 'ant-design-vue';

import { getSimpleOfficialDocTemplateList } from '#/api/oa/officialdoc/template';

defineOptions({ name: 'OaOfficialDocTemplateSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
    showSearch?: boolean;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择套红模板',
    showSearch: true,
  },
);

const emit = defineEmits<{
  change: [value: number | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const templates = ref<OaOfficialDocTemplateRespVO[]>([]); // 套红模板列表
const loading = ref(false); // 列表的加载中

/** 选中变化 */
function handleChange(value: unknown) {
  const templateId = parseId(value);
  emit('update:modelValue', templateId);
  emit('change', templateId);
}

/** 获得套红模板列表 */
async function getList() {
  loading.value = true;
  try {
    templates.value = await getSimpleOfficialDocTemplateList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return templates.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    :value="modelValue"
    :disabled="disabled"
    :allow-clear="allowClear"
    :show-search="showSearch"
    :loading="loading"
    :placeholder="placeholder"
    :options="
      templates.map((template) => ({
        label: template.name,
        value: template.id,
      }))
    "
    option-filter-prop="label"
    @update:value="handleChange"
  />
</template>

<script lang="ts" setup>
import type { OaOfficialDocTemplateRespVO } from '#/api/oa/officialdoc/template';

import { onMounted, ref } from 'vue';

import { parseId } from '@vben/utils';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleOfficialDocTemplateList } from '#/api/oa/officialdoc/template';

defineOptions({ name: 'OaOfficialDocTemplateSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    filterable?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    clearable: true,
    disabled: false,
    filterable: true,
    modelValue: undefined,
    placeholder: '请选择套红模板',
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
  <ElSelect
    :model-value="modelValue"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :loading="loading"
    :placeholder="placeholder"
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="template in templates"
      :key="template.id"
      :value="template.id!"
      :label="template.name"
    />
  </ElSelect>
</template>

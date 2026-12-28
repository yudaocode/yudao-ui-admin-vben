<script lang="ts" setup>
import type { SelectValue } from 'ant-design-vue/es/select';

import type { NotifyTemplateSimpleRespVO } from '#/api/system/notify/template';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleNotifyTemplateList } from '#/api/system/notify/template';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'NotifyTemplateSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: string;
    placeholder?: string;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择站内信模板',
  },
);

const emit = defineEmits<{
  change: [template: NotifyTemplateSimpleRespVO | undefined];
  'update:modelValue': [value: string | undefined];
}>();

const loading = ref(false);
const templateList = ref<NotifyTemplateSimpleRespVO[]>([]);
const options = computed(() =>
  buildStatusOptions(templateList.value).map((template) => ({
    label: `${template.name}（${template.code}）`,
    value: template.code,
    disabled: template.disabled,
  })),
);

/** 选中变化 */
function handleChange(value: SelectValue) {
  const templateCode = typeof value === 'string' ? value : undefined;
  emit('update:modelValue', templateCode);
  emit(
    'change',
    templateList.value.find((template) => template.code === templateCode),
  );
}

/** 加载站内信模板精简列表 */
async function getList() {
  loading.value = true;
  try {
    templateList.value = await getSimpleNotifyTemplateList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: string) {
  const id = arguments.length > 0 ? value : props.modelValue;
  const item = templateList.value.find((option) => option.code === id);
  return item ? `${item.name}（${item.code}）` : '';
}

/** 初始化 */
onMounted(getList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-bind="$attrs"
    :allow-clear="allowClear"
    :disabled="disabled"
    :loading="loading"
    :options="options"
    :placeholder="placeholder"
    :value="props.modelValue"
    class="w-full"
    option-filter-prop="label"
    show-search
    @change="handleChange"
  />
</template>

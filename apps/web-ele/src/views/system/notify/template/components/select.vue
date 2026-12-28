<script lang="ts" setup>
import type { NotifyTemplateSimpleRespVO } from '#/api/system/notify/template';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleNotifyTemplateList } from '#/api/system/notify/template';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'NotifyTemplateSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    modelValue?: string;
    placeholder?: string;
  }>(),
  {
    clearable: true,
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
const options = computed(() => buildStatusOptions(templateList.value)); // 停用项置底并禁用

const selectValue = computed({
  get: () => props.modelValue,
  set: (value: string | undefined) => {
    emit('update:modelValue', value || undefined);
  },
});

/** 选中变化 */
function handleChange(value: string | undefined) {
  emit(
    'change',
    templateList.value.find((template) => template.code === value),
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
  <ElSelect
    v-bind="$attrs"
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="template in options"
      :key="template.id"
      :label="`${template.name}（${template.code}）`"
      :value="template.code"
      :disabled="template.disabled"
    />
  </ElSelect>
</template>

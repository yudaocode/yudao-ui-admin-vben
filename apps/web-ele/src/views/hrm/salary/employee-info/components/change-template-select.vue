<script lang="ts" setup>
import type { HrmSalaryChangeTemplateRespVO } from '#/api/hrm/salary/config/change-template';

import { onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSalaryChangeTemplateList } from '#/api/hrm/salary/config/change-template';

defineOptions({ name: 'HrmSalaryChangeTemplateSelect' });

const props = withDefaults(
  defineProps<{
    modelValue?: number;
  }>(),
  {
    modelValue: undefined,
  },
);

const emit = defineEmits<{
  change: [];
  'update:modelValue': [value?: number];
}>();

const loading = ref(false);
const templateList = ref<HrmSalaryChangeTemplateRespVO[]>([]);

/** 加载调薪模板 */
async function init() {
  loading.value = true;
  try {
    templateList.value = await getSalaryChangeTemplateList();
  } finally {
    loading.value = false;
  }
  return templateList.value;
}

/** 更新选中的调薪模板 */
function handleChange(value?: number) {
  emit('update:modelValue', value);
  emit('change');
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return templateList.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(init);

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, init });
</script>

<template>
  <ElSelect
    :loading="loading"
    :model-value="modelValue"
    clearable
    class="w-full"
    placeholder="请选择调薪模板"
    @change="handleChange"
  >
    <ElOption
      v-for="item in templateList"
      :key="item.id"
      :label="item.name"
      :value="item.id!"
    />
  </ElSelect>
</template>

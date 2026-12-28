<script lang="ts" setup>
import type { HrmInsuranceSchemeRespVO } from '#/api/hrm/insurance/scheme';

import { computed, onMounted, ref, watch } from 'vue';

import { Select } from 'antdv-next';

import { getSimpleInsuranceSchemeList } from '#/api/hrm/insurance/scheme';

defineOptions({ name: 'HrmInsuranceSchemeSelect' });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择参保方案',
  },
);

const emit = defineEmits<{
  change: [scheme: HrmInsuranceSchemeRespVO | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const loading = ref(false);
const schemeList = ref<HrmInsuranceSchemeRespVO[]>([]);

const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
});

const options = computed(() =>
  schemeList.value
    .filter((scheme) => scheme.id !== undefined)
    .map((scheme) => ({
      label: scheme.name,
      value: scheme.id as number,
    })),
);

/** 通知选中的参保方案 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    schemeList.value.find((scheme) => scheme.id === value),
  );
}

/** 加载参保方案列表 */
async function loadSchemeList() {
  loading.value = true;
  try {
    schemeList.value = await getSimpleInsuranceSchemeList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return schemeList.value.find((item) => item.id === id)?.name ?? '';
}

watch(
  () => props.modelValue,
  (value) => {
    if (value && schemeList.value.length === 0) {
      loadSchemeList();
    }
  },
  { immediate: true },
);

/** 初始化 */
onMounted(loadSchemeList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-model:value="selectValue"
    :allow-clear="allowClear"
    :disabled="disabled"
    :loading="loading"
    :options="options"
    :placeholder="placeholder"
    class="w-full"
    show-search
    option-filter-prop="label"
    @change="handleChange"
  />
</template>

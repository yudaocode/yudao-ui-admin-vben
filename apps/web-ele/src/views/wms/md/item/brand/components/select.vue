<script lang="ts" setup>
import type { WmsItemBrandRespVO } from '#/api/wms/md/item/brand';

import { computed, onMounted, ref } from 'vue';

import { parseId } from '@vben/utils';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleItemBrandList } from '#/api/wms/md/item/brand';

defineOptions({ name: 'WmsItemBrandSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    clearable: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择商品品牌',
  },
);

const emit = defineEmits<{
  change: [brand: undefined | WmsItemBrandRespVO];
  'update:modelValue': [value: number | undefined];
}>();

const loading = ref(false);
const brandList = ref<WmsItemBrandRespVO[]>([]);

const options = computed(() =>
  brandList.value
    .filter((brand) => brand.id !== undefined)
    .map((brand) => ({
      label: brand.name,
      value: brand.id!,
    })),
);

/** 选中变化 */
function handleChange(value: number | string | undefined) {
  const brandId = parseId(value);
  emit('update:modelValue', brandId);
  emit(
    'change',
    brandList.value.find((brand) => brand.id === brandId),
  );
}

/** 加载商品品牌选项 */
async function getList() {
  loading.value = true;
  try {
    brandList.value = await getSimpleItemBrandList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return brandList.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    :clearable="clearable"
    :disabled="disabled"
    :loading="loading"
    :model-value="modelValue"
    :placeholder="placeholder"
    class="w-full"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="option in options"
      :key="option.value"
      :label="option.label"
      :value="option.value"
    />
  </ElSelect>
</template>

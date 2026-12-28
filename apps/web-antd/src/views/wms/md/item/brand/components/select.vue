<script lang="ts" setup>
import type { SelectValue } from 'ant-design-vue/es/select';

import type { WmsItemBrandRespVO } from '#/api/wms/md/item/brand';

import { computed, onMounted, ref } from 'vue';

import { parseId } from '@vben/utils';

import { Select } from 'ant-design-vue';

import { getSimpleItemBrandList } from '#/api/wms/md/item/brand';

defineOptions({ name: 'WmsItemBrandSelect', inheritAttrs: false });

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
      value: brand.id,
    })),
);

/** 选中变化 */
function handleChange(value: SelectValue) {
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
  <Select
    v-bind="$attrs"
    :allow-clear="allowClear"
    :disabled="disabled"
    :loading="loading"
    :options="options"
    :placeholder="placeholder"
    :value="modelValue"
    class="w-full"
    option-filter-prop="label"
    show-search
    @change="handleChange"
  />
</template>

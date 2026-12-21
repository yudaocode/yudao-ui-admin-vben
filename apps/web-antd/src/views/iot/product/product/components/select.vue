<!-- 产品下拉选择器组件 -->
<script lang="ts" setup>
import type { IotProductRespVO } from '#/api/iot/product/product';

import { onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleProductList } from '#/api/iot/product/product';

defineOptions({ name: 'ProductSelect' });

const props = defineProps<{
  deviceType?: number; // 设备类型过滤
  modelValue?: number;
}>();

const emit = defineEmits<{
  change: [value?: number];
  'update:modelValue': [value?: number];
}>();

const loading = ref(false);
const productList = ref<IotProductRespVO[]>([]);

/** 处理选择变化 */
function handleChange(value: any) {
  emit('update:modelValue', value as number | undefined);
  emit('change', value as number | undefined);
}

/** 加载产品列表 */
async function getProductList() {
  try {
    loading.value = true;
    productList.value = (await getSimpleProductList(props.deviceType)) || [];
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return productList.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getProductList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    :value="modelValue"
    :options="
      productList.map((product) => ({
        label: product.name,
        value: product.id,
      }))
    "
    :loading="loading"
    placeholder="请选择产品"
    allow-clear
    class="w-full"
    option-filter-prop="label"
    show-search
    @change="handleChange"
  />
</template>

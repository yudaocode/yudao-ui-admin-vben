<!-- 产品下拉选择器组件 -->
<script lang="ts" setup>
import type { IotProductRespVO } from '#/api/iot/product/product';

import { computed, onMounted, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';

import { Select } from 'ant-design-vue';

import { getSimpleProductList } from '#/api/iot/product/product';

defineOptions({ name: 'ProductSelect' });

const props = defineProps<{
  deviceType?: number; // 设备类型过滤
  filter?: (product: IotProductRespVO) => boolean; // 自定义过滤，返回 false 的产品不展示
  modelValue?: number;
  options?: IotProductRespVO[]; // 父级已加载的产品列表，范围由父级决定；传入后（含空数组）不再自行查询
  showProtocol?: boolean; // 是否在产品名称后展示接入协议
}>();

const emit = defineEmits<{
  change: [value?: number];
  'update:modelValue': [value?: number];
}>();

const loading = ref(false);
const loadedList = ref<IotProductRespVO[]>([]); // 组件自行查询的产品列表
const productList = computed(() => props.options ?? loadedList.value);

/** 处理选择变化 */
function handleChange(value: any) {
  emit('update:modelValue', value as number | undefined);
  emit('change', value as number | undefined);
}

/** 加载产品列表 */
async function getProductList() {
  try {
    loading.value = true;
    const list = (await getSimpleProductList(props.deviceType)) || [];
    const filter = props.filter;
    loadedList.value = filter
      ? list.filter((product) => filter(product))
      : list;
  } finally {
    loading.value = false;
  }
}

/** 获取产品的显示名称 */
function getProductLabel(product: IotProductRespVO) {
  if (!props.showProtocol) {
    return product.name;
  }
  // 字典没有配置该协议时，展示协议编码
  const protocolName =
    getDictLabel(DICT_TYPE.IOT_PROTOCOL_TYPE, product.protocolType) ||
    product.protocolType;
  return protocolName ? `${product.name}（${protocolName}）` : product.name;
}

/** 获取已加载的产品 */
function getProduct(id?: number) {
  return productList.value.find((item) => item.id === id);
}

/** 格式化选中值 */
function format(value?: number) {
  const product = getProduct(arguments.length > 0 ? value : props.modelValue);
  return product ? getProductLabel(product) : '';
}

/** 初始化 */
onMounted(async () => {
  if (props.options === undefined) {
    await getProductList();
  }
});

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, getProduct });
</script>

<template>
  <Select
    :value="modelValue"
    :options="
      productList.map((product) => ({
        label: getProductLabel(product),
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

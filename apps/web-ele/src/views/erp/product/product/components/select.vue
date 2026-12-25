<!-- 产品选择器：停用产品置底且不可选，父级已加载列表时通过 options 共用 -->
<script lang="ts" setup>
import type { ErpProductRespVO } from '#/api/erp/product/product';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleProductList } from '#/api/erp/product/product';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'ErpProductSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    options?: (ErpProductRespVO & { disabled?: boolean })[]; // 父级已加载的产品列表，传入（含空数组）时原样使用，不再自行请求
    placeholder?: string;
    status?: number; // 只查询该状态的产品，参见 CommonStatusEnum 枚举；不传时查询全部
  }>(),
  {
    options: undefined,
    placeholder: '请选择产品',
    status: undefined,
  },
);

const modelValue = defineModel<number>(); // 产品编号

const productList = ref<(ErpProductRespVO & { disabled?: boolean })[]>([]);
const productOptions = computed(() => props.options ?? productList.value);

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return productOptions.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return;
  }
  productList.value = buildStatusOptions(
    await getSimpleProductList(props.status),
  );
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :placeholder="placeholder"
    filterable
  >
    <ElOption
      v-for="item in productOptions"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>

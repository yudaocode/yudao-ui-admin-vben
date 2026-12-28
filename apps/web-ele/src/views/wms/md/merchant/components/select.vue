<script lang="ts" setup>
import type { WmsMerchantRespVO } from '#/api/wms/md/merchant';

import { computed, onMounted, ref, watch } from 'vue';

import {
  CustomerMerchantTypeList,
  SupplierMerchantTypeList,
} from '@vben/constants';
import { parseId } from '@vben/utils';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleMerchantList } from '#/api/wms/md/merchant';

defineOptions({ name: 'WmsMerchantSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    customer?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
    supplier?: boolean;
  }>(),
  {
    clearable: true,
    customer: false,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择往来企业',
    supplier: false,
  },
);

const emit = defineEmits<{
  change: [merchant: undefined | WmsMerchantRespVO];
  'update:modelValue': [value: number | undefined];
}>();

const loading = ref(false);
const merchantList = ref<WmsMerchantRespVO[]>([]);

const options = computed(() =>
  merchantList.value
    .filter((merchant) => merchant.id !== undefined)
    .map((merchant) => ({
      label: merchant.name,
      value: merchant.id!,
    })),
);

/** 选中变化 */
function handleChange(value: number | string | undefined) {
  const merchantId = parseId(value);
  emit('update:modelValue', merchantId);
  emit(
    'change',
    merchantList.value.find((merchant) => merchant.id === merchantId),
  );
}

/** 加载往来企业选项 */
async function getList() {
  let types: number[] | undefined;
  if (props.supplier) {
    types = SupplierMerchantTypeList;
  } else if (props.customer) {
    types = CustomerMerchantTypeList;
  }
  loading.value = true;
  try {
    merchantList.value = await getSimpleMerchantList(
      types ? { types } : undefined,
    );
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return merchantList.value.find((item) => item.id === id)?.name ?? '';
}

watch(
  () => [props.supplier, props.customer],
  () => {
    getList();
  },
);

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

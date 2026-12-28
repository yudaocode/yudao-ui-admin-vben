<script lang="ts" setup>
import type { CrmProductRespVO } from '#/api/crm/product';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleProductList } from '#/api/crm/product';

defineOptions({ name: 'CrmProductSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    options?: CrmProductRespVO[]; // 父级已加载的产品列表，传入后（含空数组）不再自查
    placeholder?: string;
  }>(),
  {
    options: undefined,
    placeholder: '请选择产品',
  },
);

const selectValue = defineModel<number>();
const loadedList = ref<CrmProductRespVO[]>([]); // 未传 options 时自查的产品列表
const list = computed(() => props.options ?? loadedList.value);

/** 格式化选中值 */
function format(...args: [value?: number]) {
  const value = args.length > 0 ? args[0] : selectValue.value;
  return list.value.find((item) => item.id === value)?.name ?? '';
}

/** 初始化 */
onMounted(async () => {
  if (props.options !== undefined) {
    return;
  }
  loadedList.value = await getSimpleProductList();
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder">
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id"
    />
  </ElSelect>
</template>

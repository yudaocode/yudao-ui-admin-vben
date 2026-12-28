<script lang="ts" setup>
import type { FmsVoucherTemplateCategoryRespVO } from '#/api/fms/config/voucher-template-category';

import { computed, ref } from 'vue';

import { Button, Select } from 'ant-design-vue';

import CategoryManage from './category-manage.vue';

defineOptions({ name: 'FmsVoucherTemplateCategorySelect' });

const props = withDefaults(
  defineProps<{
    accountSetId?: number;
    categories: FmsVoucherTemplateCategoryRespVO[];
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    accountSetId: undefined,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择模板分类',
  },
);

const emit = defineEmits<{
  change: [categories: FmsVoucherTemplateCategoryRespVO[]];
  'update:modelValue': [value: number | undefined];
}>();

const categoryManageRef = ref<InstanceType<typeof CategoryManage>>();
const categoryOptions = computed(() =>
  props.categories.map((item) => ({ label: item.name, value: item.id! })),
);
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
});

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return props.categories.find((item) => item.id === id)?.name ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <div class="flex w-full gap-2">
    <Select
      v-model:value="selectValue"
      allow-clear
      class="flex-1"
      :disabled="disabled"
      :options="categoryOptions"
      :placeholder="placeholder"
    />
    <Button :disabled="disabled" @click="categoryManageRef?.open()">
      管理分类
    </Button>
  </div>
  <CategoryManage
    ref="categoryManageRef"
    :account-set-id="accountSetId"
    @change="emit('change', $event)"
    @select="emit('update:modelValue', $event)"
  />
</template>

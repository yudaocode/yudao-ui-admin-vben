<!-- 邮箱服务选择 -->
<script lang="ts" setup>
import type { OaMailProviderRespVO } from '#/api/oa/mail/provider';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleMailProviderList } from '#/api/oa/mail/provider';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'OaMailProviderSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    modelValue?: number;
  }>(),
  { disabled: false, clearable: true, modelValue: undefined },
);
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined];
}>();

const list = ref<OaMailProviderRespVO[]>([]); // 邮箱服务配置
const options = computed(() =>
  buildStatusOptions(list.value).map((item) => ({
    label: item.name,
    value: item.id!,
    disabled: item.disabled,
  })),
);
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
});

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return list.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleMailProviderList();
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-model:value="selectValue"
    :options="options"
    :disabled="disabled"
    :allow-clear="clearable"
    placeholder="请选择邮箱服务"
    show-search
    option-filter-prop="label"
    class="w-full"
  />
</template>

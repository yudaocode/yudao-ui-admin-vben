<script lang="ts" setup>
import type { MesTmToolTypeRespVO } from '#/api/mes/tm/tool/type';

import { onMounted, ref } from 'vue';

import { parseId } from '@vben/utils';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleToolTypeList } from '#/api/mes/tm/tool/type';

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
    placeholder: '请选择工具类型',
  },
);
const emit = defineEmits<{
  change: [row?: MesTmToolTypeRespVO];
  'update:modelValue': [value?: number];
}>();
const list = ref<MesTmToolTypeRespVO[]>([]); // 工具类型列表

/** 加载工具类型列表 */
async function getList() {
  list.value = await getSimpleToolTypeList();
}

/** 处理工具类型选择变化 */
function handleChange(value: number | string | undefined) {
  const toolTypeId = parseId(value);
  emit('update:modelValue', toolTypeId);
  emit(
    'change',
    list.value.find((item) => item.id === toolTypeId),
  );
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return list.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    :clearable="clearable"
    :disabled="disabled"
    :model-value="modelValue"
    :placeholder="placeholder"
    class="w-full"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id!"
    />
  </ElSelect>
</template>

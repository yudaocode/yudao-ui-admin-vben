<!-- 质检指标结果值说明输入 -->
<script lang="ts" setup>
import { computed } from 'vue';

import { MesQcResultValueType } from '@vben/constants';

import { RadioGroup } from 'ant-design-vue';

import { DictTypeSelect } from '#/views/system/dict/components';

defineOptions({ name: 'QcIndicatorResultSpecificationInput' });

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    resultType?: number;
  }>(),
  {
    modelValue: undefined,
    resultType: undefined,
  },
);
const emit = defineEmits<{
  'update:modelValue': [value?: string];
}>();

const fileOptions = [
  { label: '图片/照片', value: 'IMG' },
  { label: '文件', value: 'FILE' },
];

const innerValue = computed({
  get: () => props.modelValue,
  set: (value?: string) => emit('update:modelValue', value),
});
</script>

<template>
  <RadioGroup
    v-if="resultType === MesQcResultValueType.FILE"
    v-model:value="innerValue"
    :options="fileOptions"
  />
  <DictTypeSelect
    v-else-if="resultType === MesQcResultValueType.DICT"
    v-model="innerValue"
    allow-clear
    class="w-full"
    placeholder="请选择字典类型"
    show-search
    option-filter-prop="label"
  />
</template>

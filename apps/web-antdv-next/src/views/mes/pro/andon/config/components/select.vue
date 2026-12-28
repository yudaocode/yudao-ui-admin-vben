<!-- MES 安灯配置选择器：纯下拉，前端按 reason 过滤 -->
<script lang="ts" setup>
import type { MesProAndonConfigRespVO } from '#/api/mes/pro/andon/config';

import { computed, onMounted, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { parseId } from '@vben/utils';

import { Select } from 'antdv-next';

import { getAndonConfigList } from '#/api/mes/pro/andon/config';
import { DictTag } from '#/components/dict-tag';

defineOptions({ name: 'AndonConfigSelect', inheritAttrs: false });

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
    placeholder: '请选择呼叫原因',
  },
);

const emit = defineEmits<{
  change: [item: MesProAndonConfigRespVO | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const allList = ref<MesProAndonConfigRespVO[]>([]);
const selectOptions = computed(() =>
  allList.value.map((item) => ({
    label: item.reason,
    value: item.id,
    raw: item,
  })),
);

const selectValue = computed({
  get: () => props.modelValue,
  set: (value: number | undefined) => {
    emit('update:modelValue', value);
  },
});

/** 前端过滤：按 reason 模糊匹配 */
function handleFilter(input: string, option: any) {
  const keyword = input.toLowerCase();
  const item = option?.raw as MesProAndonConfigRespVO | undefined;
  return Boolean(item?.reason?.toLowerCase().includes(keyword));
}

/** 选中变化 */
function handleChange(value: any) {
  const nextValue = value === undefined ? undefined : parseId(value);
  const item = allList.value.find((o) => o.id === nextValue);
  emit('change', item);
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return allList.value.find((item) => item.id === id)?.reason ?? '';
}

/** 初始化 */
onMounted(async () => {
  allList.value = (await getAndonConfigList()) || [];
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="selectValue"
    :allow-clear="allowClear"
    :disabled="disabled"
    :filter-option="handleFilter"
    :placeholder="placeholder"
    class="w-full"
    show-search
    :options="selectOptions"
    @change="handleChange"
  >
    <template #optionRender="{ option }">
      <div class="flex items-center gap-2">
        <span>{{ option.data.raw.reason }}</span>
        <DictTag
          :type="DICT_TYPE.MES_PRO_ANDON_LEVEL"
          :value="option.data.raw.level"
        />
      </div>
    </template>
  </Select>
</template>

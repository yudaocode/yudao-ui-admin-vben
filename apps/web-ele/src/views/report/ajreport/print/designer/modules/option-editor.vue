<script lang="ts" setup>
import type { PrintOptionMeta } from '@vben/plugins/ajreport/runtime';

import { computed, ref } from 'vue';

import { getSwitchContract } from '@vben/plugins/ajreport/runtime';

import { ElColorPicker, ElOption, ElSelect, ElSwitch } from 'element-plus';

import DraftInput from './draft-input.vue';

/**
 * 单个属性的编辑控件：按属性目录的控件类型渲染，按取值类型转换；空值表示恢复引擎默认
 * name：属性名，开关按该属性自己的序列化合同读写（见 option-catalog 的 getSwitchContract）
 */
defineOptions({ name: 'PrintOptionEditor' });

const props = defineProps<{
  meta: PrintOptionMeta;
  name?: string;
  value: any;
}>();
const emit = defineEmits<{
  change: [value: any];
}>();

const switchContract = computed(() => getSwitchContract(props.name));

const selectValue = computed(() =>
  props.value === undefined || props.value === null ? '' : String(props.value),
);

/** 按取值类型转换：空串恢复默认 */
function emitValue(raw: any) {
  if (raw === '' || raw === null || raw === undefined) {
    emit('change', undefined);
    return;
  }
  if (props.meta.valueType === 'number') {
    const number = Number(raw);
    emit('change', Number.isFinite(number) ? number : undefined);
  } else if (props.meta.valueType === 'boolean') {
    emit('change', raw === true || raw === 'true');
  } else {
    emit('change', String(raw));
  }
}

// 可输入新值的下拉：选项之外的值输入后按回车（allow-create）或失焦提交
const searchText = ref('');

/** 按名称或值匹配选项 */
function matchOption(input: string, option?: Record<string, any>) {
  const keyword = input.toLowerCase();
  return (
    String(option?.label ?? '')
      .toLowerCase()
      .includes(keyword) ||
    String(option?.value ?? '')
      .toLowerCase()
      .includes(keyword)
  );
}
const filteredOptions = computed(() =>
  props.meta.options.filter((item) => matchOption(searchText.value, item)),
);

/** 选中选项 */
function handleSelectChange(value: any) {
  searchText.value = '';
  emitValue(value);
}

/** 提交输入的新值 */
function commitSearch() {
  const text = searchText.value;
  searchText.value = '';
  if (text && text !== selectValue.value) {
    emitValue(text);
  }
}

/** 下拉收起（失焦）时提交未选择的输入文本 */
function handleVisibleChange(visible: boolean) {
  if (!visible) {
    commitSearch();
  }
}
</script>

<template>
  <ElSelect
    v-if="meta.control === 'select'"
    :filter-method="(text: string) => (searchText = text)"
    :model-value="selectValue || undefined"
    allow-create
    default-first-option
    filterable
    style="width: 100%"
    @change="handleSelectChange"
    @visible-change="handleVisibleChange"
  >
    <ElOption
      v-for="item in filteredOptions"
      :key="String(item.value)"
      :label="item.label"
      :value="item.value"
    />
  </ElSelect>
  <ElSwitch
    v-else-if="meta.control === 'switch'"
    :model-value="switchContract.isOn(value)"
    @change="
      (checked: any) =>
        emit('change', checked ? switchContract.on : switchContract.off)
    "
  />
  <DraftInput
    v-else-if="meta.control === 'number'"
    :value="
      typeof value === 'number' ? value : value ? Number(value) : undefined
    "
    type="number"
    @change="(number: null | number) => emit('change', number ?? undefined)"
  />
  <div
    v-else-if="meta.control === 'color'"
    class="flex w-full items-center gap-1.5"
  >
    <!-- 取色值统一为小写六位 hex，与原生取色器一致 -->
    <ElColorPicker
      :model-value="value || ''"
      color-format="hex"
      @change="
        (color: null | string) =>
          emit('change', color?.toLowerCase() || undefined)
      "
    />
    <DraftInput
      :value="value"
      clearable
      @change="(text: string) => emit('change', text || undefined)"
    />
  </div>
  <DraftInput
    v-else
    :rows="2"
    :type="meta.control === 'textarea' ? 'textarea' : 'text'"
    :value="value"
    clearable
    @change="(text: string) => emitValue(text)"
  />
</template>

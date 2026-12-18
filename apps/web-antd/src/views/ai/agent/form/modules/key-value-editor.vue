<!-- AI Agent 编排台的键值编辑：一行一组名称、值，用于鉴权请求头、Nacos 连接参数 -->
<script lang="ts" setup>
import { ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Button, Input, InputPassword, Select } from 'ant-design-vue';

/** AI Agent 编排台的键值编辑 */
defineOptions({ name: 'AiAgentKeyValueEditor' });

const props = withDefaults(
  defineProps<{
    addText?: string;
    keyOptions?: string[]; // 名称的可选项；不传时自由输入
    keyPlaceholder?: string;
    max?: number; // 最多几行
    secretKeys?: string[]; // 值按密码展示的名称；传 ['*'] 表示全部
    valuePlaceholder?: string;
  }>(),
  {
    addText: '添加',
    keyOptions: undefined,
    keyPlaceholder: '名称',
    max: 20,
    secretKeys: () => [],
    valuePlaceholder: '值',
  },
);

const modelValue = defineModel<Record<string, string>>(); // 键值；没有填名称的行不计入，由 validate 拦截
const rows = ref<{ key: string; value: string }[]>([]); // 编辑中的行，保留顺序与空行

/** 行转成键值：名称、值按原样，空名称不计入 */
function toValue() {
  const value: Record<string, string> = {};
  rows.value.forEach((row) => {
    if (row.key) {
      value[row.key] = row.value ?? '';
    }
  });
  return value;
}

/** 校验名称：名称、值都没填的行忽略，其余行的名称不能为空、不能重复；值由表单规则校验。返回第一个错误 */
function validate() {
  for (const [index, row] of rows.value.entries()) {
    if (!row.key && !row.value) {
      continue;
    }
    if (!row.key?.trim()) {
      return `请填写第 ${index + 1} 行的名称，或者删除这一行`;
    }
    if (rows.value.findIndex((item) => item.key === row.key) !== index) {
      return `名称 ${row.key} 重复，请修改或删除`;
    }
  }
  return undefined;
}

/** 同步键值 */
function emitValue() {
  modelValue.value = toValue();
}

/** 值是否按密码展示 */
function isSecret(key: string) {
  return (
    props.secretKeys.includes('*') || props.secretKeys.includes(key?.trim())
  );
}

/** 添加一行 */
function handleAdd() {
  rows.value.push({ key: '', value: '' });
}

/** 删除一行 */
function handleRemove(index: number) {
  rows.value.splice(index, 1);
  emitValue();
}

/** 外部赋值（加载详情、切换类型）时重建行；自己发出的变更不重建，避免打断输入 */
watch(
  modelValue,
  (value) => {
    if (JSON.stringify(value ?? {}) === JSON.stringify(toValue())) {
      return;
    }
    rows.value = Object.entries(value ?? {}).map(([key, item]) => ({
      key,
      value: item,
    }));
  },
  { immediate: true, deep: true },
);

defineExpose({ validate });
</script>

<template>
  <div class="w-full">
    <div
      v-for="(row, index) in rows"
      :key="index"
      class="mb-2 flex items-center gap-2"
    >
      <Select
        v-if="keyOptions"
        v-model:value="row.key"
        show-search
        :placeholder="keyPlaceholder"
        :options="
          keyOptions.map((option) => ({
            label: option,
            value: option,
            disabled: rows.some((item) => item !== row && item.key === option),
          }))
        "
        class="!w-44 shrink-0"
        @change="emitValue"
      />
      <Input
        v-else
        v-model:value="row.key"
        :placeholder="keyPlaceholder"
        :maxlength="100"
        class="!w-44 shrink-0"
        @input="emitValue"
      />
      <InputPassword
        v-if="isSecret(row.key)"
        v-model:value="row.value"
        :placeholder="valuePlaceholder"
        :maxlength="2000"
        autocomplete="new-password"
        @input="emitValue"
      />
      <Input
        v-else
        v-model:value="row.value"
        :placeholder="valuePlaceholder"
        :maxlength="2000"
        autocomplete="off"
        @input="emitValue"
      />
      <Button
        type="link"
        danger
        :aria-label="`删除第 ${index + 1} 行`"
        @click="handleRemove(index)"
      >
        <template #icon>
          <IconifyIcon icon="lucide:trash-2" />
        </template>
      </Button>
    </div>
    <Button size="small" :disabled="rows.length >= max" @click="handleAdd">
      <template #icon>
        <IconifyIcon icon="lucide:plus" />
      </template>
      {{ addText }}
    </Button>
  </div>
</template>

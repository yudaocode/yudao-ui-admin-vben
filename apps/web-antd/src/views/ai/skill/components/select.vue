<!-- AI SKILL 选择器：当前用户可用的（本人的，或已公开且启用的） -->
<script lang="ts" setup>
import type { AiSkillRespVO } from '#/api/ai/skill';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleSkillList } from '#/api/ai/skill';

defineOptions({ name: 'AiSkillSelect', inheritAttrs: false });

withDefaults(
  defineProps<{
    placeholder?: string;
  }>(),
  {
    placeholder: '请选择 SKILL',
  },
);

const modelValue = defineModel<number | number[]>(); // 选中的技能编号，多选时为编号数组

const list = ref<AiSkillRespVO[]>([]);
const options = computed(() =>
  list.value.map((item) => ({ label: item.name, value: item.id })),
);

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => list.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、');
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleSkillList();
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-bind="$attrs"
    v-model:value="modelValue"
    :options="options"
    :placeholder="placeholder"
  />
</template>

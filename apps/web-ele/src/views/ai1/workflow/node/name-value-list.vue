<script lang="ts" setup>
import type { WorkflowNameValue } from '#/views/ai1/workflow/utils';

import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElInput } from 'element-plus';

/** AI 工作流：名称、值列表（HTTP 查询参数、请求头、表单字段，JS 代码的输入变量），值可以包含引用 */
defineOptions({ name: 'AiWorkflowNameValueList' });

withDefaults(
  defineProps<{
    field: string; // 配置字段名，聚焦时回传，用于插入变量
    namePlaceholder?: string;
    valuePlaceholder?: string;
  }>(),
  {
    namePlaceholder: '名称',
    valuePlaceholder: '值，可引用变量',
  },
);

const emit = defineEmits<{
  focus: [field: string, index: number];
}>();

const model = defineModel<WorkflowNameValue[]>();
/** 列表：缺省时视为空数组 */
const items = computed(() => model.value || []);

/** 添加一项：缺省时先建数组 */
function handleAdd() {
  if (!Array.isArray(model.value)) {
    model.value = [];
  }
  model.value.push({ name: '', value: '' });
}
</script>

<template>
  <div class="w-full">
    <div
      v-for="(item, index) in items"
      :key="index"
      class="mb-2 flex items-center gap-2"
    >
      <ElInput
        v-model="item.name"
        class="!w-[110px] shrink-0"
        :placeholder="namePlaceholder"
      />
      <ElInput
        v-model="item.value"
        :placeholder="valuePlaceholder"
        @focus="emit('focus', field, index)"
      />
      <ElButton type="danger" link @click="items.splice(index, 1)">
        <IconifyIcon icon="lucide:trash-2" />
      </ElButton>
    </div>
    <ElButton size="small" @click="handleAdd">添加</ElButton>
  </div>
</template>

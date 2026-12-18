<!-- AI 工作流：开始节点配置。输入参数即运行时填写的调用参数 -->
<script lang="ts" setup>
import { IconifyIcon } from '@vben/icons';

import { ElButton, ElCheckbox, ElInput } from 'element-plus';

defineOptions({ name: 'AiWorkflowStartNodeForm' });

const config = defineModel<Record<string, any>>('config', { required: true });

/** 添加参数 */
function handleAdd() {
  if (!Array.isArray(config.value.parameters)) {
    config.value.parameters = [];
  }
  config.value.parameters.push({ name: '', required: false });
}
</script>

<template>
  <div class="text-muted-foreground mb-2 text-[13px]">
    输入参数，引用方式：<code v-pre>{{ start.参数名 }}</code>；参数名只能包含字母、数字、下划线、中划线
  </div>
  <div
    v-for="(item, index) in config.parameters"
    :key="index"
    class="mb-2 flex items-center gap-2"
  >
    <ElInput v-model="item.name" placeholder="参数名" />
    <ElCheckbox v-model="item.required" class="shrink-0">必填</ElCheckbox>
    <ElButton type="danger" link @click="config.parameters.splice(index, 1)">
      <IconifyIcon icon="lucide:trash-2" />
    </ElButton>
  </div>
  <ElButton @click="handleAdd">添加参数</ElButton>
</template>

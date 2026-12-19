<!-- AI 工作流：开始节点配置。输入参数即运行时填写的调用参数 -->
<script lang="ts" setup>
import { IconifyIcon } from '@vben/icons';

import { Button, Checkbox, Input } from 'ant-design-vue';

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
    <Input v-model:value="item.name" placeholder="参数名" />
    <Checkbox v-model:checked="item.required" class="shrink-0">必填</Checkbox>
    <Button danger type="link" @click="config.parameters.splice(index, 1)">
      <IconifyIcon icon="lucide:trash-2" />
    </Button>
  </div>
  <Button @click="handleAdd">添加参数</Button>
</template>

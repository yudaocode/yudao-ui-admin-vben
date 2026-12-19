<!-- AI 工作流：联网搜索节点配置 -->
<script lang="ts" setup>
import { Form, FormItem, InputNumber, Switch, TextArea } from 'antdv-next';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowSearchNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

/** 点击变量：追加到搜索内容 */
function handleInsert(reference: string) {
  config.value.query = (config.value.query || '') + reference;
}
</script>

<template>
  <Form layout="vertical">
    <FormItem label="搜索内容" required>
      <TextArea
        v-model:value="config.query"
        :rows="4"
        placeholder="例如：{{start.question}} 最新进展"
      />
    </FormItem>
    <FormItem label="结果条数">
      <InputNumber
        v-model:value="config.count"
        class="!w-full"
        :min="1"
        :max="10"
        :precision="0"
        placeholder="默认 5"
      />
    </FormItem>
    <FormItem label="返回摘要">
      <Switch v-model:checked="config.summary" />
    </FormItem>
    <div class="flex gap-3">
      <FormItem class="flex-1" label="超时（秒）">
        <InputNumber
          v-model:value="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="30"
          :precision="0"
          placeholder="默认 15"
        />
      </FormItem>
      <FormItem class="flex-1" label="重试次数">
        <InputNumber
          v-model:value="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          placeholder="默认 0"
        />
      </FormItem>
    </div>
    <div class="text-muted-foreground mb-2 text-xs leading-[18px]">
      使用与 Agent
      联网搜索相同的配置（yudao.ai.web-search），未启用时节点失败；只搜索，不读取网页正文
    </div>
    <div class="text-muted-foreground text-xs">
      输出：
      <code v-pre>{{ 节点编号.text }}</code>
      （带 [n] 编号的结果文本）、
      <code v-pre>{{ 节点编号.results }}</code>
      （数组）、
      <code v-pre>{{ 节点编号.total }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </Form>
</template>

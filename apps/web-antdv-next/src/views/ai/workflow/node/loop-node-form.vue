<!-- AI 工作流：循环节点配置。体内节点在画布的循环容器内编辑 -->
<script lang="ts" setup>
import { ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Form,
  FormItem,
  Input,
  InputNumber,
  RadioGroup,
} from 'antdv-next';

import { WORKFLOW_LOOP_MODES } from '#/views/ai/workflow/utils';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowLoopNodeForm' });

defineProps<{
  references: string[]; // 可引用变量：循环之前的节点、循环本身（item、index）与循环体内的节点
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const focused = ref<'items' | number>('items'); // 最近编辑的输入框：循环数组，或输出的下标

/** 添加输出 */
function handleAddOutput() {
  if (!Array.isArray(config.value.outputs)) {
    config.value.outputs = [];
  }
  config.value.outputs.push({ name: '', value: '' });
  focused.value = config.value.outputs.length - 1;
}

/** 点击变量：追加到最近编辑的循环数组或输出值 */
function handleInsert(reference: string) {
  if (focused.value === 'items') {
    config.value.items = (config.value.items || '') + reference;
    return;
  }
  const output = config.value.outputs?.[focused.value];
  if (output) {
    output.value = (output.value || '') + reference;
  }
}
</script>

<template>
  <Form layout="vertical">
    <FormItem label="循环模式" required>
      <RadioGroup
        v-model:value="config.mode"
        button-style="solid"
        option-type="button"
        :options="WORKFLOW_LOOP_MODES"
      />
    </FormItem>
    <FormItem v-if="config.mode === 'COUNT'" label="循环次数" required>
      <InputNumber
        v-model:value="config.count"
        class="!w-full"
        :min="1"
        :max="config.maxIterations || 20"
        :precision="0"
      />
    </FormItem>
    <FormItem v-else label="循环数组" required>
      <Input
        v-model:value="config.items"
        placeholder="例如：{{start.list}}，值为数组或 JSON 数组文本"
        @focus="focused = 'items'"
      />
    </FormItem>
    <FormItem label="最大轮数">
      <InputNumber
        v-model:value="config.maxIterations"
        class="!w-full"
        :min="1"
        :max="100"
        :precision="0"
        placeholder="默认 20"
      />
      <div class="text-muted-foreground mt-1 text-xs leading-[18px]">
        数组超过最大轮数时循环失败；体内节点数 × 最大轮数不超过 1000
      </div>
    </FormItem>

    <div class="mb-2 text-[13px]">输出（每轮结束时计算，逐轮收集为数组）</div>
    <div
      v-for="(item, index) in config.outputs"
      :key="index"
      class="mb-2 flex items-center gap-2"
    >
      <Input
        v-model:value="item.name"
        class="!w-[100px] shrink-0"
        placeholder="名称"
      />
      <Input
        v-model:value="item.value"
        placeholder="例如：{{llm_1.text}}"
        @focus="focused = Number(index)"
      />
      <Button danger type="link" @click="config.outputs.splice(index, 1)">
        <IconifyIcon icon="lucide:trash-2" />
      </Button>
    </div>
    <Button @click="handleAddOutput">添加输出</Button>

    <div class="text-muted-foreground mt-3 text-xs leading-5">
      <div>
        体内引用：<code v-pre>{{ 循环编号.item }}</code>（当前元素）、<code v-pre>{{ 循环编号.index }}</code>（当前轮次，从 0 开始）
      </div>
      <div>
        循环之后：<code v-pre>{{ 循环编号.输出名称 }}</code>（数组）、<code v-pre>{{ 循环编号.count }}</code>（实际轮数）
      </div>
      <div>
        体内只有一个入口，不能并行、不能嵌套循环；可以放人工确认，每轮都会等待确认
      </div>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </Form>
</template>

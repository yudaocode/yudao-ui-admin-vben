<!-- AI 工作流：意图识别节点配置。模型从意图里选出最匹配的一个，按命中的意图走对应的出口，都不匹配走「其它意图」 -->
<script lang="ts" setup>
import type { WorkflowIntent } from '#/views/ai/workflow/utils';

import { computed, ref } from 'vue';

import { AiModelTypeEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
} from 'element-plus';

import { ModelSelect } from '#/views/ai/model/components';
import {
  nextWorkflowIntentId,
  toConditionCaseHandle,
  WORKFLOW_INTENT_MAX_COUNT,
} from '#/views/ai/workflow/utils';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowIntentNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const emit = defineEmits<{
  removeHandle: [handleId: string]; // 删除意图后，编辑器需删除该端口（sourceHandle）的出边
}>();

const config = defineModel<Record<string, any>>('config', { required: true }); // 意图识别节点配置（data.config），直接修改画布节点数据

const focusedField = ref<'instruction' | 'query'>('query');
const intents = computed<WorkflowIntent[]>(() => config.value.intents || []); // 意图列表；配置缺失时按空列表展示

/** 添加意图：编号自动生成、不可修改，保证出边 sourceHandle 稳定 */
function handleAddIntent() {
  if (!Array.isArray(config.value.intents)) {
    config.value.intents = [];
  }
  const list: WorkflowIntent[] = config.value.intents;
  list.push({
    id: nextWorkflowIntentId(list),
    name: '',
    description: '',
  });
}

/** 删除意图：通知编辑器删除该意图出口的连线 */
function handleRemoveIntent(index: number) {
  const [removed] = config.value.intents.splice(index, 1);
  if (removed) {
    emit('removeHandle', toConditionCaseHandle(removed.id));
  }
}

/** 点击变量：追加到最近聚焦的识别内容或补充说明 */
function handleInsert(reference: string) {
  const field = focusedField.value;
  config.value[field] = (config.value[field] || '') + reference;
}
</script>

<template>
  <ElForm label-position="top">
    <ElFormItem label="对话模型" required>
      <ModelSelect
        v-model="config.modelId"
        :type="AiModelTypeEnum.CHAT"
        placeholder="请选择对话模型"
        data-testid="workflow-intent-model-select"
      />
    </ElFormItem>
    <ElFormItem label="识别内容" required>
      <ElInput
        type="textarea"
        v-model="config.query"
        :rows="3"
        placeholder="例如：{{start.question}}"
        @focus="focusedField = 'query'"
      />
    </ElFormItem>
    <ElFormItem label="意图" required>
      <div class="w-full">
        <div
          v-for="(item, index) in intents"
          :key="item.id"
          class="border-border mb-2 rounded-md border p-2.5"
          data-testid="workflow-intent-item"
        >
          <div class="mb-2 flex items-center gap-2">
            <ElInput
              v-model="item.name"
              placeholder="意图名称，例如：退款"
              :maxlength="64"
            />
            <span class="text-muted-foreground shrink-0 text-xs">
              {{ item.id }}
            </span>
            <ElButton
              link
              type="danger"
              :disabled="intents.length <= 1"
              @click="handleRemoveIntent(index)"
            >
              <IconifyIcon icon="lucide:trash-2" />
            </ElButton>
          </div>
          <ElInput
            type="textarea"
            v-model="item.description"
            :rows="2"
            placeholder="可选，说明什么情况属于这个意图，帮助模型区分"
            :maxlength="500"
          />
        </div>
        <ElButton
          :disabled="intents.length >= WORKFLOW_INTENT_MAX_COUNT"
          data-testid="workflow-intent-add"
          @click="handleAddIntent"
        >
          添加意图
        </ElButton>
      </div>
    </ElFormItem>
    <ElFormItem label="补充说明">
      <ElInput
        type="textarea"
        v-model="config.instruction"
        :rows="2"
        placeholder="可选，补充分类的规则"
        @focus="focusedField = 'instruction'"
      />
    </ElFormItem>
    <div class="flex gap-2">
      <ElFormItem label="超时（秒）" class="flex-1">
        <ElInputNumber
          controls-position="right"
          v-model="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="300"
          :precision="0"
          placeholder="默认 120"
        />
      </ElFormItem>
      <ElFormItem label="失败重试次数" class="flex-1">
        <ElInputNumber
          controls-position="right"
          v-model="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          placeholder="默认 0"
        />
      </ElFormItem>
    </div>
    <div class="text-muted-foreground mb-2 text-xs leading-[18px]">
      每个意图和「其它意图」各连一条出边；模型回复无法识别出意图时节点失败，不会静默走「其它意图」
    </div>
    <div class="text-muted-foreground text-xs">
      <span>输出：</span>
      <code v-pre>{{ 节点编号.branch }}</code>
      <span>（命中的意图编号或 default）、</span>
      <code v-pre>{{ 节点编号.intent }}</code>
      <span>（意图名称）、</span>
      <code v-pre>{{ 节点编号.reason }}</code>
      <span>（理由）</span>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>

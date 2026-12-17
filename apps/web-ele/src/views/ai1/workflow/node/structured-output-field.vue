<!-- AI 工作流：结构化输出（大模型、Agent 节点）。开启后模型只输出符合 JSON Schema 的 JSON 对象 -->
<script lang="ts" setup>
import type { WorkflowStructuredOutput } from '#/views/ai1/workflow/utils';

import { computed } from 'vue';

import {
  ElButton,
  ElFormItem,
  ElInput,
  ElMessage,
  ElSwitch,
} from 'element-plus';

import {
  validateWorkflowStructuredSchema,
  WORKFLOW_STRUCTURED_OUTPUT_DEFAULT_SCHEMA,
} from '#/views/ai1/workflow/utils';

defineOptions({ name: 'AiWorkflowStructuredOutputField' });

const config = defineModel<Record<string, any>>('config', { required: true }); // 节点配置（data.config），直接修改其中的 structuredOutput

const structuredOutput = computed<WorkflowStructuredOutput>(
  () => config.value.structuredOutput || {},
); // 结构化输出配置；缺省时按未开启展示
const schemaError = computed(() =>
  validateWorkflowStructuredSchema(structuredOutput.value.schema),
);

/** 格式化 JSON Schema：不是合法的 JSON 时提示，不改内容 */
function handleFormat() {
  try {
    structuredOutput.value.schema = JSON.stringify(
      JSON.parse(structuredOutput.value.schema || ''),
      null,
      2,
    );
  } catch {
    ElMessage.warning('不是合法的 JSON，无法格式化');
  }
}

/** 开关：第一次开启时填入默认的 JSON Schema；关闭时保留已填写的 Schema */
function handleEnabledChange(enabled: boolean | number | string) {
  config.value.structuredOutput = {
    enabled: !!enabled,
    schema:
      structuredOutput.value.schema ||
      WORKFLOW_STRUCTURED_OUTPUT_DEFAULT_SCHEMA,
  };
}
</script>

<template>
  <ElFormItem label="结构化输出">
    <div class="w-full">
      <div class="flex items-center gap-2">
        <ElSwitch
          :model-value="!!structuredOutput.enabled"
          data-testid="workflow-structured-output-switch"
          @change="handleEnabledChange"
        />
        <span class="text-muted-foreground text-xs">
          开启后模型只输出 JSON，解析结果放在
          <code v-pre>{{ 节点编号.structured }}</code>
        </span>
      </div>
      <template v-if="structuredOutput.enabled">
        <ElInput
          type="textarea"
          v-model="structuredOutput.schema"
          class="mt-2"
          :rows="8"
          placeholder="JSON Schema，顶层的 type 必须是 object"
          data-testid="workflow-structured-output-schema"
        />
        <div class="mt-1 flex items-start justify-between gap-2">
          <span class="text-destructive text-xs leading-[22px]">
            {{ schemaError }}
          </span>
          <ElButton
            type="primary"
            link
            size="small"
            class="shrink-0"
            data-testid="workflow-structured-output-format"
            @click="handleFormat"
          >
            格式化
          </ElButton>
        </div>
        <div class="text-muted-foreground mt-1 text-xs leading-[18px]">
          按 required 与各属性的 type 检查模型回复，不符合时节点失败；下游用
          <code v-pre>{{ 节点编号.structured.属性 }}</code> 引用
        </div>
      </template>
    </div>
  </ElFormItem>
</template>

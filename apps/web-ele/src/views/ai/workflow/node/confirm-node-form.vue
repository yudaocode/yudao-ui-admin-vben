<!-- AI 工作流：人工确认节点配置。运行到本节点前挂起，在运行详情中填写表单后继续 -->
<script lang="ts" setup>
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElCheckbox,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElSelect,
} from 'element-plus';

import { WORKFLOW_CONFIRM_FIELD_TYPES } from '#/views/ai/workflow/utils';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowConfirmNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

/** 添加表单字段 */
function handleAddField() {
  if (!Array.isArray(config.value.fields)) {
    config.value.fields = [];
  }
  config.value.fields.push({
    name: '',
    label: '',
    type: 'text',
    required: false,
  });
}

/** 点击变量：追加到确认提示 */
function handleInsert(reference: string) {
  config.value.message = (config.value.message || '') + reference;
}
</script>

<template>
  <ElForm label-position="top">
    <ElFormItem label="确认提示" required>
      <ElInput
        type="textarea"
        v-model="config.message"
        :rows="4"
        placeholder="例如：请审核文案：{{llm_1.text}}"
      />
    </ElFormItem>

    <div class="mb-2 text-[13px]">表单字段（确认人填写，作为节点输出）</div>
    <div
      v-for="(field, index) in config.fields"
      :key="index"
      class="border-border mb-2 rounded border p-2"
    >
      <div class="flex items-center gap-2">
        <ElInput
          v-model="field.name"
          class="!w-[110px] shrink-0"
          placeholder="字段名"
        />
        <ElInput v-model="field.label" placeholder="显示名称" />
        <ElButton type="danger" link @click="config.fields.splice(index, 1)">
          <IconifyIcon icon="lucide:trash-2" />
        </ElButton>
      </div>
      <div class="mt-2 flex items-center gap-2">
        <ElSelect
          v-model="field.type"
          class="!w-[110px]"
          :options="WORKFLOW_CONFIRM_FIELD_TYPES"
        />
        <ElCheckbox v-model="field.required">必填</ElCheckbox>
      </div>
      <ElSelect
        v-if="field.type === 'select'"
        v-model="field.options"
        class="mt-2 w-full"
        multiple
        filterable
        allow-create
        default-first-option
        no-data-text="输入选项后回车"
        placeholder="输入选项后回车"
      />
    </div>
    <ElButton
      :disabled="(config.fields || []).length >= 20"
      @click="handleAddField"
    >
      添加字段
    </ElButton>

    <ElFormItem class="mt-3" label="超时（小时）">
      <ElInputNumber
        controls-position="right"
        v-model="config.timeoutHours"
        class="!w-full"
        :min="1"
        :max="720"
        :precision="0"
        placeholder="默认 72"
      />
      <div class="text-muted-foreground mt-1 text-xs leading-[18px]">
        超时未确认时运行失败；等待期间可以停止运行
      </div>
    </ElFormItem>
    <div class="text-muted-foreground mb-2 text-xs leading-[18px]">
      有「工作流确认」权限的用户都可以确认，第一个有效提交生效；不能放在并行分支中，可以放进循环
    </div>
    <div class="text-muted-foreground text-xs">
      输出：各字段，以及 <code v-pre>{{ 节点编号.confirmUserId }}</code>、<code v-pre>{{ 节点编号.confirmTime }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>

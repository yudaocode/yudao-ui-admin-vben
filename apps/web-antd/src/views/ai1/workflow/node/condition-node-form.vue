<script lang="ts" setup>
import type {
  WorkflowCondition,
  WorkflowConditionCase,
} from '#/views/ai1/workflow/utils';

import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Button, Input, Radio, Select } from 'ant-design-vue';

import {
  createWorkflowCondition,
  isUnaryConditionOperator,
  nextConditionCaseId,
  toConditionCaseHandle,
  WORKFLOW_CONDITION_OPERATORS,
} from '#/views/ai1/workflow/utils';

import NodeReferenceTags from './node-reference-tags.vue';

/** AI 工作流：条件分支节点配置。按顺序求值，第一个命中的分支生效，都不命中走「默认」 */
defineOptions({ name: 'AiWorkflowConditionNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const emit = defineEmits<{
  removeHandle: [handleId: string]; // 删除分支后，编辑器需删除该端口（sourceHandle）的出边
}>();

/** 条件节点配置（data.config），直接修改画布节点数据 */
const config = defineModel<Record<string, any>>('config', { required: true });

/** 分支列表；配置缺失时按空列表展示 */
const cases = computed<WorkflowConditionCase[]>(() => config.value.cases || []);

/** 最近聚焦的条件输入框，用于插入变量；非响应式，只在点击变量时读取 */
let focused:
  | undefined
  | { condition: WorkflowCondition; side: 'left' | 'right' };

/** 记录聚焦的条件及左值、右值 */
function focusOn(condition: WorkflowCondition, side: 'left' | 'right') {
  focused = { condition, side };
}

/** 点击变量：追加到最近聚焦的输入框；未聚焦时追加到第一个条件的左值 */
function handleInsert(reference: string) {
  const target = focused ?? {
    condition: config.value.cases?.[0]?.conditions?.[0],
    side: 'left' as const,
  };
  if (target.condition) {
    target.condition[target.side] =
      (target.condition[target.side] || '') + reference;
  }
}

/** 添加分支：分支编号自动生成、不可修改，保证出边 sourceHandle 稳定 */
function handleAddCase() {
  if (!Array.isArray(config.value.cases)) {
    config.value.cases = [];
  }
  const list: WorkflowConditionCase[] = config.value.cases;
  list.push({
    id: nextConditionCaseId(list),
    logic: 'AND',
    conditions: [createWorkflowCondition()],
  });
}

/** 删除分支：清除聚焦记录，并通知编辑器删除该分支出口的连线 */
function handleRemoveCase(index: number) {
  const [removed] = config.value.cases.splice(index, 1);
  focused = undefined;
  if (removed) {
    emit('removeHandle', toConditionCaseHandle(removed.id));
  }
}
</script>

<template>
  <div>
    <div class="text-muted-foreground mb-2 text-[13px]">
      按顺序判断，命中第一个满足的分支；每个分支和「默认」各连一条出边
    </div>
    <div
      v-for="(item, caseIndex) in cases"
      :key="item.id"
      class="border-border mb-3 rounded-md border p-2.5"
    >
      <div class="mb-2 flex items-center justify-between">
        <span class="text-[13px] font-semibold">
          分支 {{ caseIndex + 1 }}
          <span class="text-muted-foreground ml-1 text-xs font-normal">
            {{ item.id }}
          </span>
        </span>
        <div class="flex items-center gap-2">
          <Radio.Group
            v-if="item.conditions.length > 1"
            v-model:value="item.logic"
            size="small"
            button-style="solid"
            option-type="button"
          >
            <Radio.Button value="AND">且</Radio.Button>
            <Radio.Button value="OR">或</Radio.Button>
          </Radio.Group>
          <Button
            danger
            type="link"
            :disabled="cases.length <= 1"
            @click="handleRemoveCase(caseIndex)"
          >
            <IconifyIcon icon="lucide:trash-2" />
          </Button>
        </div>
      </div>
      <div
        v-for="(condition, conditionIndex) in item.conditions"
        :key="conditionIndex"
        class="mb-2 flex flex-col gap-1"
      >
        <div class="flex items-center gap-1">
          <Input
            v-model:value="condition.left"
            placeholder="左值，如 {{start.type}}"
            @focus="focusOn(condition, 'left')"
          />
          <Button
            danger
            type="link"
            :disabled="item.conditions.length <= 1"
            @click="item.conditions.splice(conditionIndex, 1)"
          >
            <IconifyIcon icon="lucide:circle-minus" />
          </Button>
        </div>
        <div class="flex items-center gap-1">
          <Select
            v-model:value="condition.operator"
            class="!w-[110px] shrink-0"
            :options="WORKFLOW_CONDITION_OPERATORS"
          />
          <Input
            v-if="!isUnaryConditionOperator(condition.operator)"
            v-model:value="condition.right"
            placeholder="右值，支持引用"
            @focus="focusOn(condition, 'right')"
          />
        </div>
      </div>
      <Button
        size="small"
        @click="item.conditions.push(createWorkflowCondition())"
      >
        添加条件
      </Button>
    </div>
    <Button @click="handleAddCase">添加分支</Button>
    <div class="text-muted-foreground mt-2 text-xs">
      都不满足时走「默认」；输出
      <code v-pre>{{ 节点编号.branch }}</code> 为命中的分支编号或 default
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </div>
</template>

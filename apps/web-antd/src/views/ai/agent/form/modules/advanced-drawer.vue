<!-- AI Agent 编排台的高级设置：运行控制、内置能力、Hook、敏感词；点击「确定」才写回编排台，保存 Agent 时一并提交 -->
<script lang="ts" setup>
import type { AgentAdvanced } from '../../data';

import type { AiAgentCompactionConfig, AiAgentSaveReqVO } from '#/api/ai/agent';

import { useVbenDrawer } from '@vben/common-ui';
import { AiToolChoiceStrategyEnum } from '@vben/constants';

import { useVbenForm } from '#/adapter/form';
import { getSimpleToolList } from '#/api/ai/tool';

import { AGENT_COMPACTION_FIELDS, useAdvancedFormSchema } from '../../data';

/** AI Agent 编排台的高级设置 */
defineOptions({ name: 'AiAgentAdvancedDrawer' });

const emit = defineEmits<{ confirm: [data: AgentAdvanced] }>(); // 交回整理后的高级设置

let toolList: { code?: string; id?: number; name?: string }[] = []; // 当前用户可用的工具，只加载一次

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useAdvancedFormSchema(),
  showDefaultActions: false,
});

/** 可指定的工具：只能从编排台已选用的工具里选 */
async function updateToolOptions(selectedToolIds: number[]) {
  if (toolList.length === 0) {
    toolList = await getSimpleToolList();
  }
  formApi.updateSchema([
    {
      fieldName: 'toolChoiceName',
      componentProps: {
        options: toolList
          .filter((item) => selectedToolIds.includes(item.id!))
          .map((item) => ({
            label: `${item.name}（${item.code}）`,
            value: item.code,
          })),
      },
    },
  ]);
}

const [Drawer, drawerApi] = useVbenDrawer({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    // 整理：策略不是指定工具时不带工具名；压缩参数只保留填写的项，都没有填时为空
    const values = (await formApi.getValues()) as AgentAdvanced;
    const data: AgentAdvanced = {
      maxIterations: values.maxIterations,
      showToolProcess: values.showToolProcess,
      toolChoiceStrategy: values.toolChoiceStrategy,
      toolChoiceName:
        values.toolChoiceStrategy === AiToolChoiceStrategyEnum.SPECIFIC
          ? values.toolChoiceName
          : undefined,
      taskEnabled: values.taskEnabled,
      askQuestionEnabled: values.askQuestionEnabled,
      compactionEnabled: values.compactionEnabled,
      hookIds: values.hookIds ?? [],
      sensitiveFilterEnabled: values.sensitiveFilterEnabled,
      sensitiveWordConfigId: values.sensitiveWordConfigId || undefined, // 清空时按未选择提交
    };
    const config: AiAgentCompactionConfig = {};
    AGENT_COMPACTION_FIELDS.forEach(({ key }) => {
      const value = values.compactionConfig?.[key];
      if (value !== undefined && value !== null) {
        config[key] = value;
      }
    });
    data.compactionConfig = Object.keys(config).length > 0 ? config : undefined;
    await drawerApi.close();
    emit('confirm', data);
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const agent = (drawerApi.getData() ?? {}) as Partial<AiAgentSaveReqVO>;
    await formApi.resetForm();
    await formApi.setValues({
      maxIterations: agent.maxIterations,
      showToolProcess: agent.showToolProcess,
      toolChoiceStrategy: agent.toolChoiceStrategy,
      toolChoiceName: agent.toolChoiceName,
      taskEnabled: agent.taskEnabled,
      askQuestionEnabled: agent.askQuestionEnabled,
      compactionEnabled: agent.compactionEnabled,
      compactionConfig: { ...agent.compactionConfig },
      hookIds: [...(agent.hookIds ?? [])],
      sensitiveFilterEnabled: agent.sensitiveFilterEnabled,
      sensitiveWordConfigId: agent.sensitiveWordConfigId,
    });
    await updateToolOptions(agent.toolEnabled ? (agent.toolIds ?? []) : []);
  },
});
</script>

<template>
  <Drawer title="高级设置" class="w-[600px]">
    <Form class="mx-2" />
  </Drawer>
</template>

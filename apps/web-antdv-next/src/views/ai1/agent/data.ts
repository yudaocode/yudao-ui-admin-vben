import type { VbenFormSchema } from '#/adapter/form';
import type {
  AiAgentCompactionConfig,
  AiAgentSaveReqVO,
} from '#/api/ai1/agent';
import type { AiModelRespVO } from '#/api/ai1/model';

import { markRaw } from 'vue';

import {
  AiModelTypeEnum,
  AiToolChoiceStrategyEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';
import { getAgentAdminSimpleList } from '#/api/ai1/agent';
import { getSimpleHookList } from '#/api/ai1/hook';
import { getSimpleSensitiveWordConfigList } from '#/api/ai1/safety';
import { ModelSelect } from '#/views/ai1/model/components';

/** 高级设置的字段：打开时从编排台复制，确定时写回 */
export type AgentAdvanced = Pick<
  AiAgentSaveReqVO,
  | 'askQuestionEnabled'
  | 'compactionConfig'
  | 'compactionEnabled'
  | 'hookIds'
  | 'maxIterations'
  | 'sensitiveFilterEnabled'
  | 'sensitiveWordConfigId'
  | 'showToolProcess'
  | 'taskEnabled'
  | 'toolChoiceName'
  | 'toolChoiceStrategy'
>;

export const PRESET_QUESTION_MAX_COUNT = 5; // 预设问题最多条数

export const AGENT_COMPACTION_FIELDS: {
  key: keyof AiAgentCompactionConfig;
  label: string;
  max: number;
  step: number;
}[] = [
  { key: 'triggerTokens', label: '触发 Token 数', max: 2_000_000, step: 1000 },
  { key: 'triggerMessages', label: '触发消息数', max: 10_000, step: 10 },
  { key: 'keepTokens', label: '保留 Token 数', max: 2_000_000, step: 1000 },
  { key: 'keepMessages', label: '保留消息数', max: 10_000, step: 10 },
]; // 上下文压缩参数的输入项

/** 分节标题 */
function divider(fieldName: string, title: string): VbenFormSchema {
  return {
    fieldName,
    label: '',
    component: 'Divider',
    componentProps: {
      orientation: 'left',
    },
    renderComponentContent: () => {
      return {
        default: () => [title],
      };
    },
    formItemClass: 'col-span-2',
  };
}

/** 编排台高级设置的表单：运行控制、内置能力、Hook、敏感词 */
export function useAdvancedFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'maxIterations',
      label: '最大迭代轮数',
      component: 'InputNumber',
      componentProps: {
        min: 1,
        max: 100,
        class: '!w-40',
      },
      help: '一条回复里工具循环的轮数上限：一轮是模型的一次工具调用请求及其执行；超出后工具不再执行，由模型基于已有结果收尾',
      rules: 'required',
    },
    {
      fieldName: 'showToolProcess',
      label: '展示工具调用',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      help: '关闭后，对话里只展示工具的名称与状态，不展示入参与结果',
    },
    {
      fieldName: 'toolChoiceStrategy',
      label: '工具选择策略',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_TOOL_CHOICE_STRATEGY),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      help: '作用于一条回复里的每次模型请求。「必须使用」「指定工具」在达到最大迭代轮数后改为不使用，由模型收尾；个别模型不支持时由模型供应商返回错误',
    },
    {
      fieldName: 'toolChoiceName',
      label: '指定工具',
      component: 'Select',
      componentProps: {
        options: [],
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '请选择工具',
        notFoundContent: '请先在「能力配置」里开启并选择工具',
      },
      dependencies: {
        triggerFields: ['toolChoiceStrategy'],
        show: (values) =>
          values.toolChoiceStrategy === AiToolChoiceStrategyEnum.SPECIFIC,
        rules: (values) =>
          values.toolChoiceStrategy === AiToolChoiceStrategyEnum.SPECIFIC
            ? 'selectRequired'
            : null,
      },
    },
    divider('builtinDivider', '内置能力'),
    {
      fieldName: 'taskEnabled',
      label: '任务',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      help: '复杂任务先拆成任务清单（todo_write），再逐项推进并同步进度',
    },
    {
      fieldName: 'askQuestionEnabled',
      label: '向用户提问',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      help: '信息不足时暂停并向用户提问（ask_question），用户回答后接着生成',
    },
    {
      fieldName: 'compactionEnabled',
      label: '上下文压缩',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      help: '对话过长时把较早的消息整理成摘要，保留最近的原文；关闭后不再生成新的摘要。下列参数留空沿用全局配置，0 表示自动：Token 数按模型的上下文窗口计算，消息数不限制',
    },
    ...AGENT_COMPACTION_FIELDS.map((item): VbenFormSchema => ({
      fieldName: `compactionConfig.${item.key}`,
      label: item.label,
      component: 'InputNumber',
      componentProps: {
        min: 0,
        max: item.max,
        step: item.step,
        controls: false,
        placeholder: '沿用全局配置',
      },
      dependencies: {
        triggerFields: ['compactionEnabled'],
        show: (values) => !!values.compactionEnabled,
      },
      formItemClass: 'col-span-1',
    })),
    divider('hookDivider', 'Hook'),
    {
      fieldName: 'hookIds',
      label: 'Hook',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleHookList,
        labelField: 'name',
        valueField: 'id',
        mode: 'multiple',
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '无（不使用 Hook）',
      },
      help: '在每条回复的模型执行前后、每次工具执行前后依次调用，选择顺序就是执行顺序',
    },
    divider('sensitiveDivider', '敏感词'),
    {
      fieldName: 'sensitiveFilterEnabled',
      label: '敏感词过滤',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
    },
    {
      fieldName: 'sensitiveWordConfigId',
      label: '敏感词配置',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleSensitiveWordConfigList,
        labelField: 'name',
        valueField: 'id',
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '请选择敏感词配置',
      },
      dependencies: {
        triggerFields: ['sensitiveFilterEnabled'],
        disabled: (values) => !values.sensitiveFilterEnabled,
        rules: (values) =>
          values.sensitiveFilterEnabled
            ? z.number({ message: '已开启敏感词过滤，请选择敏感词配置' })
            : null,
      },
    },
  ];
}

/** 智能创建的表单：只生成草稿，不保存 */
export function useDraftFormSchema(
  onModelsLoaded: (list: AiModelRespVO[]) => void,
): VbenFormSchema[] {
  return [
    {
      fieldName: 'description',
      label: '描述',
      component: 'TextArea',
      componentProps: {
        rows: 5,
        maxlength: 500,
        showCount: true,
        placeholder: '描述这个 Agent 的用途、风格和擅长的领域（1–500 字）',
      },
      rules: z
        .string({ message: '描述不能为空' })
        .refine((value) => value.trim().length > 0, {
          message: '描述不能为空',
        }),
    },
    {
      fieldName: 'modelId',
      label: '生成模型',
      component: markRaw(ModelSelect),
      modelPropName: 'modelValue',
      componentProps: {
        type: AiModelTypeEnum.CHAT,
        placeholder: '默认对话模型',
        onLoaded: onModelsLoaded,
      },
      description:
        '只生成名称、描述、欢迎语、预设问题和系统指令；生成后在编排台中检查，点击「保存」才会保存。',
    },
  ];
}

/** Agent 筛选字段：会话、记忆、请求日志管理共用 */
export function useAgentFilterSchema() {
  return {
    fieldName: 'agentId',
    label: 'Agent',
    component: 'ApiSelect',
    componentProps: {
      api: () => getAgentAdminSimpleList(),
      labelField: 'name',
      valueField: 'id',
      showSearch: true,
      optionFilterProp: 'label',
      allowClear: true,
      placeholder: '请选择 Agent',
    },
  } satisfies VbenFormSchema;
}

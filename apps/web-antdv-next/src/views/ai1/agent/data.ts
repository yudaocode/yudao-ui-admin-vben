import type { VbenFormSchema } from '#/adapter/form';
import type { AiModelApi } from '#/api/ai1/model';

import { markRaw } from 'vue';

import { AiModelTypeEnum, DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';
import { isPositiveId } from '@vben/utils';

import { z } from '#/adapter/form';
import {
  getAgentAdminSimpleList,
  getAgentSimpleList,
} from '#/api/ai1/agent';
import { getKnowledgeSimpleList } from '#/api/ai1/knowledge';
import { getMcpSimpleList } from '#/api/ai1/mcp';
import { getUsableSandboxConfigSimpleList } from '#/api/ai1/sandbox';
import { getSkillSimpleList } from '#/api/ai1/skill';
import ModelProviderSelect from '#/views/ai1/model/components/model-provider-select.vue';
import ModelSelect from '#/views/ai1/model/components/model-select.vue';

import PresetQuestions from './modules/preset-questions.vue';

/** 预设问题最多条数 */
export const PRESET_QUESTION_MAX_COUNT = 5;

/** 表单分节标题的字段，提交时剔除 */
export const AGENT_FORM_DIVIDER_FIELDS = [
  'basicDivider',
  'modelDivider',
  'promptDivider',
  'abilityDivider',
];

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

/** 编号：安全整数，或后端按十进制字符串序列化的大 ID；提交时原样保留 */
const idSchema = z
  .union([z.number(), z.string()])
  .refine(isPositiveId, '编号无效');

/** 能力：启用后才能选择关联资源 */
function abilitySelect(
  fieldName: string,
  enabledField: string,
  label: string,
  api: () => Promise<any[]>,
): VbenFormSchema {
  return {
    fieldName,
    label: `关联${label}`,
    component: 'ApiSelect',
    componentProps: {
      api,
      labelField: 'name',
      valueField: 'id',
      mode: 'multiple',
      allowClear: true,
      showSearch: true,
      optionFilterProp: 'label',
      placeholder: `请选择${label}`,
    },
    dependencies: {
      triggerFields: [enabledField],
      disabled: (values) => !values[enabledField],
    },
    rules: z.array(z.number()).default([]),
  };
}

/** 新增/修改【我的】Agent 的表单 */
export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    divider('basicDivider', '基本信息'),
    {
      fieldName: 'name',
      label: 'Agent 名称',
      component: 'Input',
      rules: 'required',
      componentProps: {
        placeholder: '请输入 Agent 名称',
        maxlength: 64,
      },
      formItemClass: 'col-span-2',
    },
    {
      fieldName: 'avatar',
      label: '头像',
      component: 'ImageUpload',
      formItemClass: 'col-span-2',
    },
    {
      fieldName: 'category',
      label: '分类',
      component: 'Select',
      componentProps: {
        options: getDictOptions(DICT_TYPE.AI_AGENT_CATEGORY, 'number'),
        placeholder: '请选择分类',
      },
      rules: z.number({ message: '分类不能为空' }).default(0),
    },
    {
      fieldName: 'sort',
      label: '排序',
      component: 'InputNumber',
      componentProps: {
        min: 0,
        placeholder: '请输入排序',
      },
      rules: z.number().default(0),
    },
    {
      fieldName: 'description',
      label: '描述',
      component: 'TextArea',
      componentProps: {
        rows: 2,
        maxlength: 500,
        placeholder: '请输入 Agent 描述',
      },
      formItemClass: 'col-span-2',
    },
    divider('modelDivider', '模型'),
    {
      fieldName: 'providerId',
      label: '模型供应商',
      component: markRaw(ModelProviderSelect),
      modelPropName: 'modelValue',
      rules: 'selectRequired',
    },
    {
      fieldName: 'modelId',
      label: '对话模型',
      component: markRaw(ModelSelect),
      modelPropName: 'modelValue',
      componentProps: {
        type: AiModelTypeEnum.CHAT,
        placeholder: '请选择对话模型',
      },
      dependencies: {
        triggerFields: ['providerId'],
        componentProps: (values) => ({
          type: AiModelTypeEnum.CHAT,
          providerId: values.providerId,
          placeholder: '请选择对话模型',
        }),
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'temperature',
      label: '温度参数',
      component: 'InputNumber',
      componentProps: {
        min: 0,
        max: 2,
        step: 0.1,
        precision: 1,
        placeholder: '默认',
      },
    },
    {
      fieldName: 'maxTokens',
      label: '最大 Token',
      component: 'InputNumber',
      componentProps: {
        min: 1,
        step: 256,
        placeholder: '默认',
      },
    },
    divider('promptDivider', '对话设定'),
    {
      fieldName: 'systemPrompt',
      label: '系统指令',
      component: 'TextArea',
      componentProps: {
        rows: 6,
        maxlength: 10_000,
        placeholder: '请输入 Agent 系统指令',
      },
      formItemClass: 'col-span-2',
    },
    {
      fieldName: 'welcomeMessage',
      label: '欢迎语',
      component: 'TextArea',
      componentProps: {
        rows: 2,
        maxlength: 500,
        showCount: true,
        placeholder: '新会话中展示的欢迎语',
      },
      formItemClass: 'col-span-2',
    },
    {
      fieldName: 'presetQuestions',
      label: '预设问题',
      component: markRaw(PresetQuestions),
      modelPropName: 'modelValue',
      componentProps: {
        max: PRESET_QUESTION_MAX_COUNT,
      },
      rules: z
        .array(z.string().nullish())
        .default([])
        .superRefine((value, ctx) => {
          const blankIndex = value.findIndex((item) => !item?.trim());
          if (blankIndex !== -1) {
            ctx.addIssue({
              code: 'custom',
              message: `第 ${blankIndex + 1} 条预设问题不能为空，请填写或删除`,
            });
          } else if (value.length > PRESET_QUESTION_MAX_COUNT) {
            ctx.addIssue({
              code: 'custom',
              message: `预设问题最多 ${PRESET_QUESTION_MAX_COUNT} 条，请删除多余的问题`,
            });
          }
        }),
      formItemClass: 'col-span-2',
    },
    divider('abilityDivider', '能力'),
    {
      fieldName: 'skillEnabled',
      label: 'SKILL',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      rules: z.boolean().default(false),
    },
    abilitySelect('skillIds', 'skillEnabled', 'SKILL', getSkillSimpleList),
    {
      fieldName: 'mcpEnabled',
      label: 'MCP',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      rules: z.boolean().default(false),
    },
    abilitySelect('mcpIds', 'mcpEnabled', 'MCP', getMcpSimpleList),
    {
      fieldName: 'knowledgeEnabled',
      label: '知识库',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      rules: z.boolean().default(false),
    },
    abilitySelect(
      'knowledgeBaseIds',
      'knowledgeEnabled',
      '知识库',
      getKnowledgeSimpleList,
    ),
    {
      fieldName: 'subAgentEnabled',
      label: '子 Agent',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      rules: z.boolean().default(false),
    },
    {
      fieldName: 'subAgentIds',
      label: '关联子 Agent',
      component: 'ApiSelect',
      componentProps: {
        // 当前用户可用的 Agent（本人的，或已公开且启用的）；允许选择自身，运行时限制委派深度
        api: getAgentSimpleList,
        labelField: 'name',
        valueField: 'id',
        mode: 'multiple',
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '请选择可委派任务的 Agent',
      },
      dependencies: {
        triggerFields: ['subAgentEnabled'],
        disabled: (values) => !values.subAgentEnabled,
      },
      rules: z.array(idSchema).default([]),
    },
    {
      fieldName: 'sandboxConfigId',
      label: '沙箱',
      component: 'ApiSelect',
      componentProps: {
        // 当前用户可用的沙箱配置
        api: getUsableSandboxConfigSimpleList,
        labelField: 'name',
        valueField: 'id',
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '无（不使用沙箱）',
      },
      formItemClass: 'col-span-2',
    },
    {
      fieldName: 'webSearchEnabled',
      label: '联网搜索',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      rules: z.boolean().default(false),
    },
    {
      fieldName: 'memoryEnabled',
      label: '长期记忆',
      component: 'Switch',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
      rules: z.boolean().default(false),
    },
  ];
}

/** 智能创建的表单：只生成草稿，不保存 */
export function useDraftFormSchema(
  onModelsLoaded: (list: AiModelApi.Model[]) => void,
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
        '只生成名称、描述、欢迎语、预设问题和系统指令；生成后在新增表单中检查，点击「确定」才会保存。',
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

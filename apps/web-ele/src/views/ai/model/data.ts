import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiModelRespVO } from '#/api/ai/model';

import {
  AI_MODEL_INPUT_MODALITY_OPTIONS,
  AiModelInputModalityEnum,
  AiModelTypeEnum,
  CommonStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getIntDictOptions, getStringDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';
import { getSimpleModelProviderList } from '#/api/ai/model/provider';
import { buildStatusOptions } from '#/utils/format';
import { buildReasoningFormValue } from '#/views/ai/utils';

/** 是否为对话模型：温度、上下文窗口、输出 Token 上限、输入能力、思考配置只对对话模型生效 */
function isChatModel(values: Record<string, any>) {
  return values.type === AiModelTypeEnum.CHAT;
}

/** 模型新增/修改的表单 */
export function useModelFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'platform',
      label: '所属平台',
      component: 'Select',
      componentProps: {
        placeholder: '请输入平台',
        options: getStringDictOptions(DICT_TYPE.AI_PLATFORM),
        clearable: true,
      },
      rules: 'required',
    },
    {
      fieldName: 'type',
      label: '模型类型',
      component: 'Select',
      componentProps: {
        placeholder: '请输入模型类型',
        options: getIntDictOptions(DICT_TYPE.AI_MODEL_TYPE),
        clearable: true,
      },
      dependencies: {
        triggerFields: ['id'],
        disabled: (values) => !!values.id,
      },
      rules: 'required',
    },
    {
      fieldName: 'providerId',
      label: '模型供应商',
      component: 'ApiSelect',
      componentProps: {
        placeholder: '请选择模型供应商',
        api: async () => buildStatusOptions(await getSimpleModelProviderList()),
        labelField: 'name',
        valueField: 'id',
        clearable: true,
        filterable: true,
      },
      rules: 'required',
    },
    {
      component: 'Input',
      fieldName: 'name',
      label: '模型名字',
      rules: 'required',
      componentProps: {
        placeholder: '请输入模型名字',
        maxlength: 64,
      },
    },
    {
      component: 'Input',
      fieldName: 'model',
      label: '模型标识',
      rules: 'required',
      componentProps: {
        placeholder: '请输入模型标识',
        maxlength: 100,
      },
    },
    {
      component: 'ImageUpload',
      fieldName: 'iconUrl',
      label: '模型图标',
    },
    {
      component: 'Input',
      fieldName: 'description',
      label: '模型简介',
      help: '选填，展示在模型选择框中，例如：通用推荐',
      componentProps: {
        placeholder: '请输入模型简介',
        maxlength: 255,
        showWordLimit: true,
      },
    },
    {
      fieldName: 'sort',
      label: '模型排序',
      component: 'InputNumber',
      componentProps: {
        controlsPosition: 'right',
        class: '!w-full',
        placeholder: '请输入模型排序',
      },
      rules: 'required',
    },
    {
      fieldName: 'status',
      label: '开启状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
    {
      fieldName: 'temperature',
      label: '温度参数',
      component: 'InputNumber',
      componentProps: {
        controlsPosition: 'right',
        class: '!w-full',
        placeholder: '请输入温度参数',
        min: 0,
        max: 2,
        precision: 2,
      },
      dependencies: {
        triggerFields: ['type'],
        show: isChatModel,
      },
      rules: 'required',
    },
    {
      fieldName: 'topP',
      label: 'Top-P',
      component: 'InputNumber',
      help: '核采样参数，取值 0 ~ 1；选填，为空时使用厂商默认值',
      componentProps: {
        controlsPosition: 'right',
        class: '!w-full',
        min: 0,
        max: 1,
        step: 0.1,
        precision: 2,
        placeholder: '为空时使用厂商默认值',
      },
      dependencies: {
        triggerFields: ['type'],
        show: isChatModel,
      },
    },
    {
      fieldName: 'topK',
      label: 'Top-K',
      component: 'InputNumber',
      help: '候选词采样个数；选填，为空时使用厂商默认值。OpenAI 协议的平台没有该参数，不发送',
      componentProps: {
        controlsPosition: 'right',
        class: '!w-full',
        min: 1,
        precision: 0,
        placeholder: '为空时使用厂商默认值',
      },
      dependencies: {
        triggerFields: ['type'],
        show: isChatModel,
      },
    },
    {
      fieldName: 'contextTokens',
      label: '上下文窗口',
      component: 'InputNumber',
      help: '一次请求输入、输出合计的 Token 上限，按供应商的模型说明填写；会话每轮的输入预算是它减去本轮的输出预留',
      componentProps: {
        class: '!w-full',
        controlsPosition: 'right',
        min: 1,
        precision: 0,
        placeholder: '请输入上下文窗口',
      },
      dependencies: {
        triggerFields: ['type'],
        show: isChatModel,
      },
      rules: 'required',
    },
    {
      fieldName: 'maxOutputTokens',
      label: '输出 Token 上限',
      component: 'InputNumber',
      help: '模型单条回复的输出上限，必须小于上下文窗口；Agent 配置的最大 Token 不能超过它',
      componentProps: {
        controlsPosition: 'right',
        class: '!w-full',
        min: 1,
        precision: 0,
        placeholder: '请输入输出 Token 上限',
      },
      dependencies: {
        triggerFields: ['type'],
        show: isChatModel,
      },
      rules: 'required',
    },
    {
      fieldName: 'inputModalities',
      label: '输入能力',
      component: 'CheckboxGroup',
      defaultValue: [AiModelInputModalityEnum.TEXT],
      componentProps: {
        options: AI_MODEL_INPUT_MODALITY_OPTIONS,
      },
      dependencies: {
        triggerFields: ['type'],
        show: isChatModel,
      },
    },
    {
      // 思考配置：通过 model-form.vue 的 #reasoningConfig 插槽渲染，提交时转换为 reasoningConfig
      fieldName: 'reasoningConfig',
      label: '思考配置',
      component: 'Input',
      help: '档位从低到高排列，off 表示发送关闭思考的参数；思考参数需按厂商文档核对。思考 Token 也计入回复 Token 数，档位越高越可能截断。',
      defaultValue: buildReasoningFormValue(),
      dependencies: {
        triggerFields: ['type'],
        show: isChatModel,
      },
    },
  ];
}

/** 模型列表的搜索表单 */
export function useModelGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '模型名字',
      component: 'Input',
      componentProps: {
        placeholder: '请输入模型名字',
        clearable: true,
      },
    },
    {
      fieldName: 'model',
      label: '模型标识',
      component: 'Input',
      componentProps: {
        placeholder: '请输入模型标识',
        clearable: true,
      },
    },
    {
      fieldName: 'type',
      label: '模型类型',
      component: 'Select',
      componentProps: {
        placeholder: '全部类型',
        options: getIntDictOptions(DICT_TYPE.AI_MODEL_TYPE),
        clearable: true,
      },
    },
  ];
}

/** 模型列表的字段 */
export function useModelGridColumns(): VxeTableGridOptions<AiModelRespVO>['columns'] {
  return [
    {
      field: 'iconUrl',
      title: '图标',
      width: 70,
      align: 'center',
      slots: { default: 'iconUrl' },
    },
    {
      field: 'name',
      title: '模型名字',
      minWidth: 160,
    },
    {
      field: 'model',
      title: '模型标识',
      minWidth: 180,
    },
    {
      field: 'type',
      title: '模型类型',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_MODEL_TYPE },
      },
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 80,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      field: 'sort',
      title: '排序',
      minWidth: 80,
    },
    {
      field: 'temperature',
      title: '温度参数',
      minWidth: 80,
    },
    {
      field: 'contextTokens',
      title: '上下文窗口',
      minWidth: 120,
    },
    {
      field: 'maxOutputTokens',
      title: '输出 Token 上限',
      minWidth: 140,
    },
    {
      title: '操作',
      width: 200,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 远程模型导入的搜索表单 */
export function useImportGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'model',
      label: '模型标识',
      component: 'Input',
      componentProps: {
        placeholder: '请输入模型标识',
        clearable: true,
      },
    },
  ];
}

/** 远程模型导入的字段 */
export function useImportGridColumns(): VxeTableGridOptions['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    { type: 'seq', title: '序号', width: 60 },
    {
      field: 'model',
      title: '模型标识',
      align: 'left',
      headerAlign: 'left',
      minWidth: 200,
    },
    // 上下文窗口、输出上限按供应商返回的元数据预填，可以更正；勾选的模型两项都必须填写
    {
      field: 'contextTokens',
      title: '上下文窗口',
      width: 150,
      slots: { default: 'contextTokens' },
    },
    {
      field: 'maxOutputTokens',
      title: '输出 Token 上限',
      width: 150,
      slots: { default: 'maxOutputTokens' },
    },
    {
      field: 'imported',
      title: '状态',
      width: 110,
      slots: { default: 'imported' },
    },
  ];
}

/** 模型供应商请求 Header 的表单行 */
export interface ProviderHeaderRow {
  key: string;
  value: string;
}

/** 模型供应商新增/修改的表单 */
export function useProviderFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'platform',
      label: '所属平台',
      component: 'Select',
      componentProps: {
        placeholder: '请选择平台',
        options: getStringDictOptions(DICT_TYPE.AI_PLATFORM),
        clearable: true,
      },
      rules: 'required',
    },
    {
      component: 'Input',
      fieldName: 'name',
      label: '模型供应商',
      rules: 'required',
      componentProps: {
        placeholder: '请输入模型供应商',
        maxlength: 50,
      },
    },
    {
      component: 'ImageUpload',
      fieldName: 'avatar',
      label: '头像',
      componentProps: {
        showDescription: false,
      },
    },
    {
      component: 'Input',
      fieldName: 'url',
      label: '接口地址',
      help: '选填，自定义 API 地址，如 https://api.deepseek.com/v1',
      componentProps: {
        placeholder: '请输入接口地址',
        maxlength: 200,
      },
    },
    {
      component: 'Input',
      fieldName: 'apiKey',
      label: 'API 密钥',
      help: `可填写明文密钥，或 \${OPENAI_API_KEY} 这样的环境变量；\${NAME} 只读取服务器的操作系统环境变量，不读取配置文件中的其它配置`,
      componentProps: {
        placeholder: '请输入 API 密钥',
        maxlength: 200,
        type: 'password',
        showPassword: true,
        autocomplete: 'new-password',
      },
      rules: 'required',
    },
    {
      // 请求 Header：通过 provider-form.vue 的 #headerList 插槽渲染，提交时转换为 headers
      fieldName: 'headerList',
      label: '请求 Header',
      component: 'Input',
      help: '值中可使用 {session} 占位符，发起请求时自动替换为当前会话编号，例如 x-opencode-session: {session}',
      defaultValue: [] as ProviderHeaderRow[],
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        rows: 2,
        maxlength: 255,
      },
    },
  ];
}

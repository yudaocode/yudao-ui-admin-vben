import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiToolRespVO } from '#/api/ai/tool';

import { AiScriptTypeEnum, CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';
import { getToolBeanNameList } from '#/api/ai/tool';

const PUBLIC_STATUS_OPTIONS = [
  { label: '已公开', value: true },
  { label: '未公开', value: false },
];

const INPUT_SCHEMA_PLACEHOLDER = `如 ${JSON.stringify({
  type: 'object',
  properties: {
    orderNo: {
      type: 'string',
      description: '订单号',
    },
  },
  required: ['orderNo'],
})}`; // 入参 Schema 的占位示例

/** 解析 JSON 对象：空文本、非法 JSON、非对象时返回 undefined */
export function parseJsonObject(
  text?: null | string,
): Record<string, any> | undefined {
  if (!text || !text.trim()) {
    return undefined;
  }
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}

/** 格式化 JSON Schema：合法的 JSON 对象缩进展示，否则原样返回 */
export function formatToolSchema(schema?: string) {
  const value = parseJsonObject(schema);
  return value ? JSON.stringify(value, null, 2) : (schema ?? '');
}

/** 获得脚本代码的说明 */
function getScriptCodeTip(type?: number) {
  return type === AiScriptTypeEnum.GROOVY
    ? 'Groovy 脚本与后端同进程执行、没有隔离：需要平台开启 yudao.ai.custom-tool.groovy-enabled'
    : 'JavaScript 只做数据转换：定义 function main(input)，返回值作为工具结果';
}

/** 获得脚本代码的占位提示 */
function getScriptCodePlaceholder(type?: number) {
  return type === AiScriptTypeEnum.GROOVY
    ? 'import java.util.Map;\n\npublic class MyTool {\n    public Object execute(Map<String, Object> arguments) {\n        return "结果";\n    }\n}'
    : 'function main(input) {\n  return { result: input.a + input.b }\n}';
}

/** 校验可选的 JSON Schema：可不填，填写时必须是 JSON 对象 */
function jsonObjectRule() {
  return z
    .string()
    .nullish()
    .refine((value) => !value?.trim() || !!parseJsonObject(value), {
      message: '需为合法 JSON 对象',
    });
}

/** 新增/修改的表单：getType 返回当前脚本类型，用于切换脚本代码的说明 */
export function useFormSchema(
  getType: () => number | undefined,
): VbenFormSchema[] {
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
      component: 'Input',
      fieldName: 'name',
      label: '工具名称',
      rules: 'required',
      formItemClass: 'col-span-1',
      componentProps: {
        placeholder: '请输入工具名称',
        maxlength: 100,
      },
    },
    {
      component: 'Input',
      fieldName: 'code',
      label: '工具标识',
      help: '模型调用时使用的函数名：字母开头，只能包含字母、数字、下划线',
      rules: z
        .string({ message: '工具标识不能为空' })
        .min(1, { message: '工具标识不能为空' })
        .regex(/^[a-z]\w{0,63}$/i, {
          message: '工具标识需以字母开头，只能包含字母、数字、下划线',
        }),
      formItemClass: 'col-span-1',
      componentProps: {
        placeholder: '如 query_order',
        maxlength: 64,
      },
    },
    {
      component: 'TextArea',
      fieldName: 'description',
      label: '工具描述',
      help: '告诉模型这个工具能做什么、什么时候调用',
      rules: 'required',
      componentProps: {
        rows: 2,
        placeholder: '请输入工具描述',
        maxlength: 1000,
      },
    },
    {
      component: 'Input',
      fieldName: 'category',
      label: '分类',
      formItemClass: 'col-span-1',
      componentProps: {
        placeholder: '如 查询、通知',
        maxlength: 64,
      },
    },
    {
      component: 'Input',
      fieldName: 'version',
      label: '版本号',
      defaultValue: '1.0.0',
      rules: z
        .string()
        .regex(/^\d+\.\d+\.\d+$/, {
          message: '版本号格式为 主版本.次版本.修订号',
        })
        .or(z.literal(''))
        .nullish(),
      formItemClass: 'col-span-1',
      componentProps: {
        placeholder: '如 1.0.0',
        maxlength: 32,
      },
    },
    {
      component: 'RadioGroup',
      fieldName: 'status',
      label: '状态',
      rules: z.number().default(CommonStatusEnum.ENABLE),
      formItemClass: 'col-span-1',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        buttonStyle: 'solid',
        optionType: 'button',
      },
    },
    {
      component: 'Switch',
      fieldName: 'needConfirm',
      label: '调用前确认',
      help: '开启后，Agent 调用该工具前需要用户在对话中确认',
      defaultValue: false,
      formItemClass: 'col-span-1',
      componentProps: { class: 'w-auto' }, // 表单统一 w-full，开关保持原宽
    },
    {
      component: 'Divider',
      fieldName: 'implementDivider',
      hideLabel: true,
      componentProps: { titlePlacement: 'start' },
      renderComponentContent: () => ({ default: () => ['工具实现'] }),
    },
    {
      component: 'RadioGroup',
      fieldName: 'type',
      label: '脚本类型',
      rules: z.number().default(AiScriptTypeEnum.JAVASCRIPT),
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE),
        buttonStyle: 'solid',
        optionType: 'button',
      },
    },
    {
      component: 'ApiSelect',
      fieldName: 'beanName',
      label: 'Bean 名称',
      help: '后端已注册的工具 Bean，由开发者在代码中实现',
      rules: 'selectRequired',
      componentProps: {
        api: getToolBeanNameList,
        afterFetch: (list: string[]) =>
          (list ?? []).map((name) => ({ label: name, value: name })),
        labelField: 'label',
        valueField: 'value',
        placeholder: '请选择 Bean 名称',
        showSearch: true,
        allowClear: true,
      },
      dependencies: {
        triggerFields: ['type'],
        if: (values) => values.type === AiScriptTypeEnum.BEAN,
      },
    },
    {
      component: 'TextArea',
      fieldName: 'scriptCode',
      label: '脚本代码',
      rules: 'required',
      description: () => getScriptCodeTip(getType()),
      componentProps: {
        rows: 10,
        class: 'font-mono',
      },
      dependencies: {
        triggerFields: ['type'],
        if: (values) => values.type !== AiScriptTypeEnum.BEAN,
        componentProps: (values) => ({
          placeholder: getScriptCodePlaceholder(values.type),
        }),
      },
    },
    {
      component: 'TextArea',
      fieldName: 'inputSchema',
      label: '入参 Schema',
      help: 'JSON Schema 对象，告诉模型如何组装入参；不填表示无入参',
      rules: jsonObjectRule(),
      componentProps: {
        rows: 5,
        class: 'font-mono',
        placeholder: INPUT_SCHEMA_PLACEHOLDER,
      },
    },
    {
      component: 'TextArea',
      fieldName: 'outputSchema',
      label: '出参 Schema',
      rules: jsonObjectRule(),
      componentProps: {
        rows: 3,
        class: 'font-mono',
        placeholder: 'JSON Schema 对象，仅用于说明返回结构，可不填',
      },
    },
  ];
}

/** 列表的搜索表单：控制台额外支持按公开状态筛选 */
export function useGridFormSchema(manager = false): VbenFormSchema[] {
  const schema: VbenFormSchema[] = [
    {
      fieldName: 'name',
      label: '工具名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入工具名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'type',
      label: '脚本类型',
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE),
        placeholder: '请选择脚本类型',
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择状态',
      },
    },
  ];
  if (manager) {
    schema.push({
      fieldName: 'publicStatus',
      label: '是否公开',
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: PUBLIC_STATUS_OPTIONS,
        placeholder: '请选择是否公开',
      },
    });
  }
  return schema;
}

/** 列表的字段：manager 为控制台工具管理，否则为个人工具配置 */
export function useGridColumns(
  manager = false,
): VxeTableGridOptions<AiToolRespVO>['columns'] {
  return [
    { field: 'id', title: '编号', width: 80 },
    { field: 'name', title: '工具名称', minWidth: 140 },
    { field: 'code', title: '工具标识', minWidth: 150 },
    {
      field: 'type',
      title: '脚本类型',
      width: 110,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_SCRIPT_TYPE },
      },
    },
    {
      field: 'beanName',
      title: '实现',
      minWidth: 160,
      formatter: ({ row }) =>
        row.type === AiScriptTypeEnum.BEAN ? (row.beanName ?? '') : '脚本代码',
    },
    {
      field: 'needConfirm',
      title: '调用前确认',
      width: 100,
      slots: { default: 'needConfirm' },
    },
    { field: 'version', title: '版本', width: 90 },
    ...(manager
      ? [
          {
            field: 'status',
            title: '状态',
            width: 90,
            cellRender: {
              name: 'CellDict',
              props: { type: DICT_TYPE.COMMON_STATUS },
            },
          },
          {
            field: 'userId',
            title: '创建者',
            width: 110,
            formatter: ({ cellValue }: { cellValue?: number }) =>
              cellValue ? `用户#${cellValue}` : '-',
          },
          {
            field: 'publicStatus',
            title: '公开状态',
            width: 100,
            slots: { default: 'publicStatus' },
          },
          {
            field: 'agentNames',
            title: '引用 Agent',
            minWidth: 180,
            slots: { default: 'agentNames' },
          },
        ]
      : [
          {
            field: 'agentNames',
            title: '引用 Agent',
            minWidth: 180,
            slots: { default: 'agentNames' },
          },
          {
            field: 'status',
            title: '状态',
            width: 90,
            cellRender: {
              name: 'CellDict',
              props: { type: DICT_TYPE.COMMON_STATUS },
            },
          },
          { field: 'description', title: '描述', minWidth: 180 },
        ]),
    {
      field: 'createTime',
      title: '创建时间',
      width: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: manager ? 150 : 140,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiMcpRespVO } from '#/api/ai1/mcp';

import {
  AI_MCP_TRANSPORT_OPTIONS,
  AiMcpTransportEnum,
  CommonStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';
import { formatMcpDisplayUrl } from '#/views/ai1/utils/format';

/** 公开状态的选项 */
const PUBLIC_STATUS_OPTIONS = [
  { label: '已公开', value: true },
  { label: '未公开', value: false },
];

/** 获得传输方式名称 */
export function getMcpTransportLabel(transport?: string) {
  return (
    AI_MCP_TRANSPORT_OPTIONS.find((item) => item.value === transport)?.label ||
    transport ||
    ''
  );
}

/** 解析 JSON 对象：空文本、非法 JSON、非对象时返回 undefined */
export function parseJsonObject(
  text?: string,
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

/** 校验可选的 JSON 对象文本 */
function jsonObjectRule(message: string) {
  return z
    .string()
    .optional()
    .refine((value) => !value?.trim() || !!parseJsonObject(value), {
      message,
    });
}

/** 新增/修改的表单：transportOptions 已按 ai1:mcp:stdio 权限过滤 */
export function useFormSchema(
  transportOptions: typeof AI_MCP_TRANSPORT_OPTIONS,
): VbenFormSchema[] {
  const isHttp = (values: Record<string, any>) =>
    values.transport !== AiMcpTransportEnum.STDIO;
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
      label: 'MCP 名称',
      rules: 'required',
      componentProps: {
        placeholder: '请输入MCP 名称',
        maxlength: 100,
      },
    },
    {
      component: 'RadioGroup',
      fieldName: 'transport',
      label: '传输方式',
      rules: z.string().default(AiMcpTransportEnum.HTTP),
      componentProps: {
        options: transportOptions,
      },
      description:
        '本地进程（stdio）默认关闭，仅开启后由拥有 ai1:mcp:stdio 权限的平台管理员登记；服务端会再次校验',
    },
    // 远程配置
    {
      component: 'Input',
      fieldName: 'url',
      label: '服务地址',
      rules: 'required',
      componentProps: {
        placeholder: '如 https://xxx/mcp',
        maxlength: 200,
      },
      dependencies: {
        triggerFields: ['transport'],
        if: isHttp,
      },
    },
    {
      component: 'Textarea',
      fieldName: 'headers',
      label: '请求头(JSON)',
      rules: jsonObjectRule('请求头需为合法 JSON 对象'),
      componentProps: {
        rows: 3,
        placeholder: `如 ${JSON.stringify({ Authorization: 'Bearer xxx' })}`,
        maxlength: 500,
      },
      dependencies: {
        triggerFields: ['transport'],
        if: isHttp,
      },
    },
    // 本地进程配置
    {
      component: 'Input',
      fieldName: 'command',
      label: '启动命令',
      rules: z
        .string({ message: '本地类型必须填写启动命令（如 npx）' })
        .refine((value) => !!value?.trim(), {
          message: '本地类型必须填写启动命令（如 npx）',
        }),
      componentProps: {
        placeholder: '如 npx',
        maxlength: 100,
      },
      dependencies: {
        triggerFields: ['transport'],
        if: (values) => !isHttp(values),
      },
    },
    {
      component: 'Textarea',
      fieldName: 'argsText',
      label: '参数',
      componentProps: {
        rows: 3,
        placeholder:
          '每行一个参数，如 -y\n@modelcontextprotocol/server-everything',
      },
      dependencies: {
        triggerFields: ['transport'],
        if: (values) => !isHttp(values),
      },
    },
    {
      component: 'Textarea',
      fieldName: 'env',
      label: '环境变量(JSON)',
      rules: jsonObjectRule('环境变量需为合法 JSON 对象'),
      componentProps: {
        rows: 3,
        placeholder: `如 ${JSON.stringify({ API_KEY: 'xxx' })}`,
        maxlength: 500,
      },
      dependencies: {
        triggerFields: ['transport'],
        if: (values) => !isHttp(values),
      },
    },
    {
      component: 'Input',
      fieldName: 'cwd',
      label: '工作目录',
      help: '选填，如 /opt/server',
      componentProps: {
        placeholder: '请输入工作目录',
        maxlength: 200,
      },
      dependencies: {
        triggerFields: ['transport'],
        if: (values) => !isHttp(values),
      },
    },
    {
      component: 'RadioGroup',
      fieldName: 'status',
      label: '状态',
      rules: z.number().default(CommonStatusEnum.ENABLE),
      componentProps: {
        options: getDictOptions(DICT_TYPE.COMMON_STATUS, 'number'),
        isButton: true,
      },
    },
    {
      component: 'InputNumber',
      fieldName: 'requestTimeoutMs',
      label: '请求超时（毫秒）',
      help: '1000 ~ 600000，为空默认 60000',
      rules: z
        .number()
        .min(1000, { message: '请求超时需在 1000 ~ 600000 毫秒之间' })
        .max(600_000, { message: '请求超时需在 1000 ~ 600000 毫秒之间' })
        .optional()
        .nullable(),
      componentProps: {
        min: 1000,
        max: 600_000,
        step: 1000,
        placeholder: '默认 60000',
        class: '!w-full',
        controlsPosition: 'right',
      },
    },
    {
      component: 'Textarea',
      fieldName: 'description',
      label: '描述',
      componentProps: {
        rows: 2,
        placeholder: '请输入描述',
        maxlength: 500,
      },
    },
    {
      component: 'Textarea',
      fieldName: 'previewConfig',
      label: 'MCP 配置(生成)',
      help: '填写上方配置项后自动生成 MCP 配置 JSON（只读）',
      componentProps: {
        rows: 6,
        readonly: true,
        placeholder: 'MCP 配置预览',
        class: 'w-full font-mono',
        resize: 'none',
      },
    },
  ];
}

/** 列表的搜索表单：控制台额外支持按公开状态筛选 */
export function useGridFormSchema(manager = false): VbenFormSchema[] {
  const schema: VbenFormSchema[] = [
    {
      fieldName: 'name',
      label: 'MCP 名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入MCP 名称',
        clearable: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        clearable: true,
        options: getDictOptions(DICT_TYPE.COMMON_STATUS, 'number'),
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
        clearable: true,
        options: PUBLIC_STATUS_OPTIONS,
        placeholder: '请选择是否公开',
      },
    });
  }
  return schema;
}

/** 列表的字段：manager 为控制台 MCP 管理，否则为个人 MCP 配置 */
export function useGridColumns(
  manager = false,
): VxeTableGridOptions<AiMcpRespVO>['columns'] {
  return [
    { field: 'id', title: '编号', width: 80 },
    { field: 'name', title: 'MCP 名称', minWidth: 140 },
    {
      field: 'transport',
      title: '传输方式',
      minWidth: 170,
      formatter: ({ cellValue }) => getMcpTransportLabel(cellValue),
    },
    {
      field: 'url',
      title: '服务地址',
      minWidth: 220,
      formatter: ({ row }) => formatMcpDisplayUrl(row),
    },
    {
      field: 'allowedTools',
      title: '允许 / 已发现工具',
      width: 150,
      formatter: ({ row }) =>
        `${row.allowedTools?.length ?? 0} / ${row.snapshotTools?.length ?? 0}`,
    },
    ...(manager
      ? []
      : [
          {
            field: 'agentNames',
            title: '引用 Agent',
            minWidth: 180,
            slots: { default: 'agentNames' },
          },
        ]),
    {
      field: 'status',
      title: '状态',
      width: 90,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    { field: 'description', title: '描述', minWidth: 140 },
    ...(manager
      ? [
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
      : []),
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

import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AjDataSetRespVO } from '#/api/report/ajreport/data-set';
import type { AjDataSourceRespVO } from '#/api/report/ajreport/data-source';

import {
  AJ_DATA_SET_CACHE_TIME_MAX,
  AJ_DATA_SET_TYPE,
  AJ_QUERY_MAX_LENGTH,
  CommonStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getIntDictOptions, getStringDictOptions } from '@vben/hooks';
import { AJ_CODE_PATTERN } from '@vben/plugins/ajreport';

import { z } from '#/adapter/form';
import { getSimpleDataSourceList } from '#/api/report/ajreport/data-source';

import {
  AJ_CACHE_TIME_TIP,
  AJ_HTTP_HEADER_PLACEHOLDER,
  AJ_HTTP_METHOD_OPTIONS,
} from './constants';

/** 数据源下拉的选项：值为数据源编码 */
export function toDataSourceOptions(list: AjDataSourceRespVO[]) {
  return list.map((item) => ({
    label: `${item.name}[${item.code}]`,
    value: item.code,
  }));
}

/** 文本必填：去掉首尾空格后不能为空 */
function requiredText(message: string, max?: number) {
  return z.string({ message }).superRefine((value, ctx) => {
    if (value.trim().length === 0) {
      ctx.addIssue({ code: 'custom', message });
    } else if (max && value.length > max) {
      ctx.addIssue({ code: 'custom', message: `不超过${max}个字符` });
    }
  });
}

/** 请求头：标准 JSON 须是对象；不是标准 JSON 但形如 {…} 的（AJ 宽松写法、参数占位符）放行，由后端替换参数后按 AJ 解析 */
function getHttpHeaderError(value: null | string | undefined) {
  if (!value || !value.trim()) {
    return undefined;
  }
  const text = value.trim();
  try {
    const header = JSON.parse(text);
    return header === null ||
      typeof header !== 'object' ||
      Array.isArray(header)
      ? '请求头必须是 JSON 对象'
      : undefined;
  } catch {
    return text.startsWith('{') && text.endsWith('}')
      ? undefined
      : '请求头不是合法的 JSON';
  }
}

/** 是否 SQL 数据集 */
const isSql = (values: Record<string, any>) =>
  values.type === AJ_DATA_SET_TYPE.SQL;

/** 是否按字段填写的 HTTP 数据集 */
const isHttpFields = (values: Record<string, any>) =>
  values.type === AJ_DATA_SET_TYPE.HTTP && !values.httpRawMode;

/** 新增/修改的表单：query 字段用代码编辑器，code 字段带「生成」按钮，都由弹窗通过插槽渲染 */
export function useFormSchema(
  dataSourceOptions: Array<{ label: string; value: string }> = [],
  isUpdate = false,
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
      fieldName: 'version',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      component: 'Input',
      fieldName: 'type',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      // HTTP 请求配置不是标准 JSON 时为 true：按原文编辑，不拆字段
      component: 'Switch',
      fieldName: 'httpRawMode',
      defaultValue: false,
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'sourceCode',
      label: '数据源',
      component: 'Select',
      componentProps: {
        options: dataSourceOptions,
        placeholder: '请选择数据源',
        showSearch: true,
        optionFilterProp: 'label',
      },
      rules: 'selectRequired',
      dependencies: {
        triggerFields: ['type'],
        if: isSql,
      },
    },
    {
      fieldName: 'code',
      label: '数据集编码',
      component: 'Input',
      componentProps: {
        placeholder: '唯一标识，创建后不可修改',
        disabled: isUpdate,
      },
      defaultValue: '',
      rules: z
        .string()
        .min(1, '数据集编码必填')
        .max(50, '不超过50个字符')
        .regex(AJ_CODE_PATTERN, '英文字母、数字或下划线'),
    },
    {
      fieldName: 'name',
      label: '数据集名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入数据集名称',
      },
      defaultValue: '',
      rules: requiredText('数据集名称必填', 100),
    },
    {
      fieldName: 'description',
      label: '数据集描述',
      component: 'Input',
      componentProps: {
        placeholder: '请输入数据集描述',
      },
      formItemClass: 'col-span-2',
      rules: z.string().max(255, '不超过255个字符').nullish(),
    },
    {
      fieldName: 'cacheTime',
      label: '结果缓存',
      component: 'InputNumber',
      componentProps: {
        min: 0,
        max: AJ_DATA_SET_CACHE_TIME_MAX,
        step: 30,
        precision: 0,
        class: '!w-36',
      },
      defaultValue: 0,
      help: AJ_CACHE_TIME_TIP,
      suffix: () => '秒',
      dependencies: {
        triggerFields: ['type'],
        if: isSql,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
    {
      fieldName: 'query',
      label: '查询SQL',
      component: 'Textarea',
      defaultValue: '',
      formItemClass: 'col-span-3',
      rules: requiredText('查询内容必填', AJ_QUERY_MAX_LENGTH),
      dependencies: {
        triggerFields: ['type'],
        if: isSql,
      },
    },
    {
      fieldName: 'httpRaw',
      label: '请求配置',
      component: 'Textarea',
      componentProps: {
        autoSize: { minRows: 4, maxRows: 10 },
      },
      defaultValue: '',
      description:
        'AJ 的宽松 JSON 写法（如单引号、键不带引号），按原文保存，由后端按 AJ 解析',
      formItemClass: 'col-span-3',
      rules: requiredText('请求配置必填', AJ_QUERY_MAX_LENGTH),
      dependencies: {
        triggerFields: ['type', 'httpRawMode'],
        if: (values) =>
          values.type === AJ_DATA_SET_TYPE.HTTP && !!values.httpRawMode,
      },
    },
    {
      fieldName: 'httpMethod',
      label: '请求方式',
      component: 'Select',
      componentProps: {
        options: AJ_HTTP_METHOD_OPTIONS,
      },
      defaultValue: 'GET',
      dependencies: {
        triggerFields: ['type', 'httpRawMode'],
        if: isHttpFields,
      },
    },
    {
      fieldName: 'httpApiUrl',
      label: '请求路径',
      component: 'Input',
      componentProps: {
        placeholder: '请输入请求路径',
      },
      defaultValue: '',
      formItemClass: 'col-span-2',
      rules: requiredText('请求路径必填'),
      dependencies: {
        triggerFields: ['type', 'httpRawMode'],
        if: isHttpFields,
      },
    },
    {
      fieldName: 'httpHeader',
      label: '请求头',
      component: 'Input',
      componentProps: {
        placeholder: AJ_HTTP_HEADER_PLACEHOLDER,
      },
      defaultValue: '',
      formItemClass: 'col-span-3',
      rules: z
        .string()
        .nullish()
        .superRefine((value, ctx) => {
          const message = getHttpHeaderError(value);
          if (message) {
            ctx.addIssue({ code: 'custom', message });
          }
        }),
      dependencies: {
        triggerFields: ['type', 'httpRawMode'],
        if: isHttpFields,
      },
    },
    {
      fieldName: 'httpBody',
      label: '请求体',
      component: 'Input',
      componentProps: {
        placeholder: '请输入请求体',
      },
      defaultValue: '',
      formItemClass: 'col-span-3',
      dependencies: {
        triggerFields: ['type', 'httpRawMode'],
        if: isHttpFields,
      },
    },
  ];
}

/** 复制的表单：新编码默认为「原编码_copy」，可以改 */
export function useCopyFormSchema(): VbenFormSchema[] {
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
      fieldName: 'name',
      label: '数据集名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入数据集名称',
      },
      rules: z.string().min(1, '请输入数据集名称').max(100, '不超过100个字符'),
    },
    {
      fieldName: 'code',
      label: '数据集编码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入数据集编码',
      },
      rules: z
        .string()
        .min(1, '请输入数据集编码')
        .max(50, '不超过50个字符')
        .regex(AJ_CODE_PATTERN, '英文字母、数字或下划线'),
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'code',
      label: '数据集编码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入数据集编码',
        allowClear: true,
      },
    },
    {
      fieldName: 'name',
      label: '数据集名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入数据集名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'sourceCode',
      label: '数据源',
      component: 'ApiSelect',
      componentProps: {
        api: async () => toDataSourceOptions(await getSimpleDataSourceList()),
        placeholder: '请选择数据源',
        allowClear: true,
        showSearch: true,
        optionFilterProp: 'label',
      },
    },
    {
      fieldName: 'type',
      label: '数据集类型',
      component: 'Select',
      componentProps: {
        options: getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TYPE),
        placeholder: '请选择数据集类型',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AjDataSetRespVO>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'id',
      title: 'ID',
      minWidth: 80,
    },
    {
      field: 'code',
      title: '数据集编码',
      minWidth: 140,
    },
    {
      field: 'name',
      title: '数据集名称',
      minWidth: 140,
    },
    {
      field: 'description',
      title: '描述',
      minWidth: 160,
    },
    {
      field: 'sourceCode',
      title: '数据源编码',
      minWidth: 140,
    },
    {
      field: 'type',
      title: '数据集类型',
      minWidth: 110,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.REPORT_AJ_DATA_SET_TYPE },
      },
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 90,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

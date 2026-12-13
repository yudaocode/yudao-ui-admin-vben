import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  AjDataSourceRespVO,
  AjDataSourceTypeRespVO,
} from '#/api/report/ajreport/data-source';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions, getStringDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';

/** HTTP 数据源的类型值：只有它支持第三方鉴权 */
export const AJ_HTTP_DATA_SOURCE_TYPE = 'http';

const AJ_CODE_PATTERN = /^\w+$/; // 编码类字段允许的字符：英文字母、数字、下划线

/** 第三方鉴权的表单字段：开启时提交为 config.auth，关闭时不提交 */
export const AUTH_FIELDS = [
  'apiUrl',
  'method',
  'header',
  'body',
  'tokenPath',
  'tokenHeader',
  'tokenPrefix',
] as const;

/**
 * 连接项在表单中的字段名
 *
 * 各类型的连接项定义不同（同名字段的默认值也不同），所以按类型拆成独立字段，再用 dependencies.if 只渲染、校验当前类型的连接项
 */
export function getConfigFieldName(type: string, name: string) {
  return `config__${type}__${name}`;
}

/** 第三方鉴权在表单中的字段名 */
export function getAuthFieldName(
  name: 'enabled' | (typeof AUTH_FIELDS)[number],
) {
  return `auth__${name}`;
}

/**
 * 指定类型的连接项、第三方鉴权的默认值：打开弹窗、切换类型时按它重置（同源）
 *
 * 1. 连接项取类型定义的默认值，口令不回填（同源，新增、修改都需要手动输入）
 * 2. 第三方鉴权默认关闭，鉴权方式默认 POST，令牌请求头默认 Authorization（同源）
 *
 * 连接项的 schema 在打开弹窗、加载类型定义后才生成，表单不会再按 schema 生成默认值，所以统一在这里提供
 */
export function getConnectionDefaultValues(
  type: string,
  fields: AjDataSourceTypeRespVO['fields'],
) {
  const values: Record<string, boolean | string> = {
    [getAuthFieldName('enabled')]: false,
  };
  for (const name of AUTH_FIELDS) {
    values[getAuthFieldName(name)] = '';
  }
  values[getAuthFieldName('method')] = 'POST';
  values[getAuthFieldName('tokenHeader')] = 'Authorization';
  for (const field of fields) {
    values[getConfigFieldName(type, field.name)] =
      field.inputType === 'password' ? '' : (field.defaultValue ?? '');
  }
  return values;
}

/** 连接项的表单 schema */
function useConfigFormSchema(
  typeList: AjDataSourceTypeRespVO[],
  isUpdate: boolean,
): VbenFormSchema[] {
  const schema: VbenFormSchema[] = [];
  for (const { type, fields } of typeList) {
    for (const field of fields) {
      const placeholder =
        field.placeholder ||
        `${field.inputType === 'select' ? '请选择' : '请输入'}${field.label}`;
      const item: VbenFormSchema = {
        fieldName: getConfigFieldName(type, field.name),
        label: field.label,
        component: 'Input',
        componentProps: { placeholder },
        rules: field.required ? 'required' : undefined,
        dependencies: {
          triggerFields: ['type'],
          if: (values) => values.type === type,
        },
      };
      switch (field.inputType) {
        case 'password': {
          item.component = 'InputPassword';
          item.componentProps = {
            autocomplete: 'new-password',
            // 已保存的口令不回显：修改时需重新输入，留空即保存为空口令
            placeholder: isUpdate
              ? `已保存的${field.label}不回显，请重新输入；留空表示无${field.label}`
              : placeholder,
          };
          break;
        }
        case 'select': {
          item.component = 'Select';
          item.componentProps = { options: field.options || [], placeholder };
          break;
        }
        case 'textarea': {
          item.component = 'Textarea';
          item.componentProps = {
            autoSize: { minRows: 2, maxRows: 6 },
            placeholder,
          };
          break;
        }
      }
      schema.push(item);
    }
  }
  return schema;
}

/** 第三方鉴权的表单 schema：只有 HTTP 数据源；先请求令牌，再写入业务请求的请求头 */
function useAuthFormSchema(isUpdate: boolean): VbenFormSchema[] {
  const enabledField = getAuthFieldName('enabled');
  const showAuth = (values: Record<string, any>) =>
    values.type === AJ_HTTP_DATA_SOURCE_TYPE && !!values[enabledField];
  const authDependencies = {
    triggerFields: ['type', enabledField],
    if: showAuth,
  };
  // 鉴权请求头、请求体：同口令，已保存的值不回显，修改时需重新输入
  const secretPlaceholder = (placeholder: string) =>
    isUpdate ? `已保存的值不回显，请重新输入；${placeholder}` : placeholder;
  return [
    {
      fieldName: enabledField,
      label: '第三方鉴权',
      component: 'Switch',
      description: `取数前先发鉴权请求，从 JSON 响应中按令牌路径取出令牌，写入业务请求的令牌请求头。鉴权请求不替换 \${参数}；账号、密钥请写在鉴权请求头或请求体中，它们同密码一样不回显，修改时请重新输入`,
      dependencies: {
        triggerFields: ['type'],
        if: (values) => values.type === AJ_HTTP_DATA_SOURCE_TYPE,
      },
    },
    {
      fieldName: getAuthFieldName('apiUrl'),
      label: '鉴权路径',
      component: 'Textarea',
      componentProps: {
        autoSize: { minRows: 2, maxRows: 6 },
        placeholder: '请输入鉴权接口的地址',
      },
      rules: 'required',
      dependencies: authDependencies,
    },
    {
      fieldName: getAuthFieldName('method'),
      label: '鉴权方式',
      component: 'Input',
      componentProps: { placeholder: '请输入请求方式，例如说 POST' },
      rules: 'required',
      dependencies: authDependencies,
    },
    {
      fieldName: getAuthFieldName('header'),
      label: '鉴权请求头',
      component: 'Textarea',
      componentProps: {
        autoSize: { minRows: 2, maxRows: 6 },
        placeholder: secretPlaceholder(
          'JSON 对象，例如说 {"Content-Type":"application/json"}',
        ),
      },
      dependencies: authDependencies,
    },
    {
      fieldName: getAuthFieldName('body'),
      label: '鉴权请求体',
      component: 'Textarea',
      componentProps: {
        autoSize: { minRows: 2, maxRows: 6 },
        placeholder: secretPlaceholder('请输入鉴权请求体'),
      },
      dependencies: authDependencies,
    },
    {
      fieldName: getAuthFieldName('tokenPath'),
      label: '令牌路径',
      component: 'Input',
      componentProps: {
        placeholder: '令牌在 JSON 响应中的路径，例如说 data.token',
      },
      rules: 'required',
      dependencies: authDependencies,
    },
    {
      fieldName: getAuthFieldName('tokenHeader'),
      label: '令牌请求头',
      component: 'Input',
      componentProps: { placeholder: '例如说 Authorization' },
      rules: 'required',
      dependencies: authDependencies,
    },
    {
      fieldName: getAuthFieldName('tokenPrefix'),
      label: '令牌前缀',
      component: 'Input',
      componentProps: {
        placeholder: '可空，例如说「Bearer 」（含末尾空格）',
      },
      dependencies: authDependencies,
    },
  ];
}

/** 新增/修改的表单 */
export function useFormSchema(
  typeList: AjDataSourceTypeRespVO[] = [],
  isUpdate = false,
  onTypeChange?: (type: string) => void,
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
      fieldName: 'type',
      label: '数据源类型',
      component: 'Select',
      componentProps: {
        options: getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE),
        placeholder: '请选择数据源类型',
        disabled: isUpdate,
        // 只在用户选择时触发，打开弹窗时 setValues 回填类型不触发
        onChange: onTypeChange,
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'code',
      label: '数据源编码',
      component: 'Input',
      componentProps: {
        placeholder: '唯一标识',
        disabled: isUpdate,
      },
      rules: z
        .string()
        .min(1, '数据源编码必填')
        .max(100, '不超过100个字符')
        .regex(AJ_CODE_PATTERN, '英文字母、数字或下划线'),
    },
    {
      fieldName: 'name',
      label: '数据源名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入数据源名称',
      },
      rules: z.string().min(1, '数据源名称必填').max(100, '不超过100个字符'),
    },
    {
      fieldName: 'description',
      label: '数据源描述',
      component: 'Textarea',
      componentProps: {
        autoSize: { minRows: 2, maxRows: 4 },
        placeholder: '请输入数据源描述',
      },
      rules: z.string().max(255, '不超过255个字符').nullish(),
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
    ...useConfigFormSchema(typeList, isUpdate),
    ...useAuthFormSchema(isUpdate),
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'code',
      label: '数据源编码',
      component: 'Input',
      componentProps: {
        placeholder: '请输入数据源编码',
        allowClear: true,
      },
    },
    {
      fieldName: 'name',
      label: '数据源名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入数据源名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'type',
      label: '数据源类型',
      component: 'Select',
      componentProps: {
        options: getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE),
        placeholder: '请选择数据源类型',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AjDataSourceRespVO>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'id',
      title: 'ID',
      minWidth: 80,
    },
    {
      field: 'code',
      title: '数据源编码',
      minWidth: 140,
    },
    {
      field: 'name',
      title: '数据源名称',
      minWidth: 140,
    },
    {
      field: 'description',
      title: '数据源描述',
      minWidth: 160,
    },
    {
      field: 'type',
      title: '数据源类型',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE },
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
      width: 160,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

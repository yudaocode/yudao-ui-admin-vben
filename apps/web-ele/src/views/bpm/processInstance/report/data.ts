import type { VbenFormSchema } from '#/adapter/form';
import type {
  VxeGridPropTypes,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';
import type { BpmProcessInstanceApi } from '#/api/bpm/processInstance';

import { markRaw } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';

import { getSimpleUserList } from '#/api/system/user';
import { NumberRangeInput } from '#/components/number-range-input';
import { getRangePickerDefaultProps } from '#/utils';

/** 表单字段的查询方式，与后端 formFieldsParams 的 op 一致 */
export type FormFieldQueryOp = 'dateRange' | 'like' | 'numberRange';

export interface FormField {
  field: string;
  title: string;
  type: string;
  queryOp?: FormFieldQueryOp; // 查询方式，为空时不支持查询
  precision?: number; // 计数器的精度
}

/** 模糊匹配的提示 */
const LIKE_HELP = '模糊匹配：% 匹配任意多个字符，_ 匹配任意一个字符';

/**
 * 获得表单字段的查询方式；返回 undefined 时，表示暂不支持，不展示搜索项
 *
 * 1. 输入框（多行输入框的 type 也是 input）：模糊匹配
 * 2. 计数器：数字范围
 * 3. 日期（date、datetime 类型），并且是默认的值格式：日期区间。值按 YYYY-MM-DD、YYYY-MM-DD HH:mm:ss 字符串比较
 */
export function getFormFieldQueryOp(
  rule: Record<string, any>,
): FormFieldQueryOp | undefined {
  if (rule.type === 'input') {
    return 'like';
  }
  if (rule.type === 'inputNumber') {
    return 'numberRange';
  }
  const { type = 'date', valueFormat } = rule.props || {};
  if (
    rule.type === 'datePicker' &&
    ['date', 'datetime'].includes(type) &&
    (!valueFormat ||
      ['YYYY-MM-DD', 'YYYY-MM-DD HH:mm:ss'].includes(valueFormat))
  ) {
    return 'dateRange';
  }
  return undefined;
}

/** 构建表单字段的查询参数：{ op, value }，其中范围的 value 为 [开始, 结束]；空值不传 */
export function buildFormFieldsParams(
  formFields: FormField[],
  values: Record<string, any> = {},
) {
  const params: Record<string, { op: FormFieldQueryOp; value: any }> = {};
  formFields.forEach((item) => {
    const value = values[item.field];
    if (item.queryOp && value !== undefined && value !== null && value !== '') {
      params[item.field] = { op: item.queryOp, value };
    }
  });
  return params;
}

/** 列表的搜索表单 */
export function useGridFormSchema(
  formFields: FormField[] = [],
): VbenFormSchema[] {
  // 基础搜索字段配置
  const baseFormSchema: VbenFormSchema[] = [
    {
      fieldName: 'startUserId',
      label: '发起人',
      component: 'ApiSelect',
      componentProps: {
        placeholder: '请选择发起人',
        clearable: true,
        api: getSimpleUserList,
        labelField: 'nickname',
        valueField: 'id',
      },
    },
    {
      fieldName: 'name',
      label: '流程名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入流程名称',
        clearable: true,
      },
    },
    {
      fieldName: 'status',
      label: '流程状态',
      component: 'Select',
      componentProps: {
        placeholder: '请选择流程状态',
        clearable: true,
        options: getDictOptions(
          DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS,
          'number',
        ),
      },
    },
    {
      fieldName: 'createTime',
      label: '发起时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        clearable: true,
      },
    },
    {
      fieldName: 'endTime',
      label: '结束时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        clearable: true,
      },
    },
  ];

  // 动态表单字段配置：按查询方式，展示输入框（模糊匹配）、数字范围、日期区间；不支持的类型不展示
  const dynamicFormSchema: VbenFormSchema[] = formFields
    .filter((item) => item.queryOp)
    .map((item): VbenFormSchema => {
      const fieldName = `formFieldsParams.${item.field}`;
      if (item.queryOp === 'numberRange') {
        return {
          fieldName,
          label: item.title,
          component: markRaw(NumberRangeInput),
          componentProps: {
            precision: item.precision,
          },
        };
      }
      if (item.queryOp === 'dateRange') {
        return {
          fieldName,
          label: item.title,
          // 使用 DatePicker 的 daterange：RangePicker 在 ele 适配器中固定为 datetimerange，会要求选择时分秒
          component: 'DatePicker',
          componentProps: {
            type: 'daterange',
            startPlaceholder: '开始日期',
            endPlaceholder: '结束日期',
            clearable: true,
            valueFormat: 'YYYY-MM-DD',
          },
        };
      }
      return {
        fieldName,
        label: item.title,
        help: LIKE_HELP,
        component: 'Input',
        componentProps: {
          placeholder: `请输入${item.title}`,
          clearable: true,
        },
      };
    });

  return [...baseFormSchema, ...dynamicFormSchema];
}

/** 列表的字段 */
export function useGridColumns(
  formFields: FormField[] = [],
): VxeTableGridOptions['columns'] {
  // 基础列配置
  const baseColumns: VxeGridPropTypes.Columns<BpmProcessInstanceApi.ProcessInstance> =
    [
      {
        field: 'name',
        title: '流程名称',
        minWidth: 250,
        fixed: 'left',
      },
      {
        field: 'startUser.nickname',
        title: '流程发起人',
        minWidth: 200,
      },
      {
        field: 'status',
        title: '流程状态',
        minWidth: 120,
        cellRender: {
          name: 'CellDict',
          props: { type: DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS },
        },
      },
      {
        field: 'startTime',
        title: '发起时间',
        minWidth: 180,
        formatter: 'formatDateTime',
      },
      {
        field: 'endTime',
        title: '结束时间',
        minWidth: 180,
        formatter: 'formatDateTime',
      },
    ];

  // 动态表单字段列配置：根据表单字段生成对应的列，从 formVariables 中获取值
  const formFieldColumns = formFields.map((item) => ({
    field: `formVariables.${item.field}`,
    title: item.title,
    minWidth: 120,
    formatter: ({ row }: any) => {
      return row.formVariables?.[item.field] ?? '';
    },
  }));

  return [
    ...baseColumns,
    ...formFieldColumns,
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

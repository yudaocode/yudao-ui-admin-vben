import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { IotDataRuleRespVO } from '#/api/iot/rule/data/rule';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { getSimpleDataSinkList } from '#/api/iot/rule/data/sink';
import { getRangePickerDefaultProps } from '#/utils';
import { buildStatusOptions } from '#/utils/format';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '规则名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入规则名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '规则状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择状态',
        allowClear: true,
      },
    },
    {
      fieldName: 'createTime',
      label: '创建时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
  ];
}

/** 新增/修改的表单 */
export function useRuleFormSchema(): VbenFormSchema[] {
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
      label: '规则名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入规则名称',
      },
      rules: 'required',
    },
    {
      fieldName: 'description',
      label: '规则描述',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入规则描述',
        rows: 3,
      },
    },
    {
      fieldName: 'status',
      label: '规则状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
      },
      defaultValue: 0,
      rules: 'required',
    },
    {
      fieldName: 'sinkIds',
      label: '数据目的',
      component: 'ApiSelect',
      componentProps: {
        api: async () => buildStatusOptions(await getSimpleDataSinkList()),
        labelField: 'name',
        valueField: 'id',
        mode: 'multiple',
        allowClear: true,
        placeholder: '请选择数据目的',
      },
      rules: 'required',
    },
  ];
}

/** 数据源配置（行编辑表）的字段 */
export function useSourceConfigColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'productId',
      title: '产品',
      minWidth: 200,
      slots: { default: 'productId' },
    },
    {
      field: 'deviceId',
      title: '设备',
      minWidth: 200,
      slots: { default: 'deviceId' },
    },
    {
      field: 'method',
      title: '消息',
      minWidth: 200,
      slots: { default: 'method' },
    },
    {
      field: 'identifier',
      title: '标识符',
      minWidth: 250,
      slots: { default: 'identifier' },
    },
    {
      title: '操作',
      width: 80,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<IotDataRuleRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '规则编号',
      minWidth: 80,
    },
    {
      field: 'name',
      title: '规则名称',
      minWidth: 150,
    },
    {
      field: 'description',
      title: '规则描述',
      minWidth: 200,
    },
    {
      field: 'status',
      title: '规则状态',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      field: 'sourceConfigs',
      title: '数据源',
      minWidth: 100,
      formatter: ({ cellValue }) => `${cellValue?.length || 0} 个`,
    },
    {
      field: 'sinkIds',
      title: '数据目的',
      minWidth: 100,
      formatter: ({ cellValue }) => `${cellValue?.length || 0} 个`,
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 160,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

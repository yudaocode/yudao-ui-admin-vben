import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmPerformanceConfigRespVO } from '#/api/crm/performance/config';

import { BizTypeEnum, PerformanceConfigObjectTypeEnum } from '@vben/constants';
import { handleTree } from '@vben/utils';

import { getSimpleDeptList } from '#/api/system/dept';
import { getSimpleUserList } from '#/api/system/user';

export const bizTypeOptions = [
  { label: '销售目标', value: BizTypeEnum.CRM_CONTRACT },
  { label: '回款目标', value: BizTypeEnum.CRM_RECEIVABLE },
]; // 目标类型的选项

export const objectTypeOptions = [
  { label: '部门', value: PerformanceConfigObjectTypeEnum.DEPT },
  { label: '员工', value: PerformanceConfigObjectTypeEnum.USER },
]; // 对象类型的选项

export const monthFields = [
  { label: '一月', prop: 'januaryTargetPrice' },
  { label: '二月', prop: 'februaryTargetPrice' },
  { label: '三月', prop: 'marchTargetPrice' },
  { label: '四月', prop: 'aprilTargetPrice' },
  { label: '五月', prop: 'mayTargetPrice' },
  { label: '六月', prop: 'juneTargetPrice' },
  { label: '七月', prop: 'julyTargetPrice' },
  { label: '八月', prop: 'augustTargetPrice' },
  { label: '九月', prop: 'septemberTargetPrice' },
  { label: '十月', prop: 'octoberTargetPrice' },
  { label: '十一月', prop: 'novemberTargetPrice' },
  { label: '十二月', prop: 'decemberTargetPrice' },
] as const; // 各月目标的字段

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'year',
      label: '年份',
      component: 'DatePicker',
      componentProps: {
        type: 'year',
        format: 'YYYY',
        valueFormat: 'YYYY',
        placeholder: '请选择年份',
      },
      defaultValue: new Date().getFullYear().toString(),
    },
    {
      fieldName: 'bizType',
      label: '目标类型',
      component: 'Select',
      componentProps: {
        clearable: true,
        options: bizTypeOptions,
        placeholder: '请选择目标类型',
      },
    },
    {
      fieldName: 'objectType',
      label: '对象类型',
      component: 'Select',
      componentProps: {
        clearable: true,
        options: objectTypeOptions,
        placeholder: '请选择对象类型',
      },
    },
    {
      fieldName: 'deptObjectId',
      label: '部门',
      component: 'ApiTreeSelect',
      componentProps: {
        checkStrictly: true,
        api: async () => handleTree(await getSimpleDeptList()),
        labelField: 'name',
        valueField: 'id',
        childrenField: 'children',
        defaultExpandAll: true,
        placeholder: '请选择部门',
        clearable: true,
      },
      dependencies: {
        triggerFields: ['objectType'],
        show: (values) =>
          values.objectType === PerformanceConfigObjectTypeEnum.DEPT,
      },
    },
    {
      fieldName: 'userObjectId',
      label: '员工',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleUserList,
        clearable: true,
        filterable: true,
        labelField: 'nickname',
        valueField: 'id',
        placeholder: '请选择员工',
      },
      dependencies: {
        triggerFields: ['objectType'],
        show: (values) =>
          values.objectType === PerformanceConfigObjectTypeEnum.USER,
      },
    },
  ];
}

/** 新增/修改的表单 */
export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'year',
      label: '年份',
      component: 'DatePicker',
      componentProps: {
        type: 'year',
        format: 'YYYY',
        valueFormat: 'YYYY',
        placeholder: '请选择年份',
      },
      rules: 'required',
    },
    {
      fieldName: 'bizType',
      label: '目标类型',
      component: 'Select',
      componentProps: {
        options: bizTypeOptions,
        placeholder: '请选择目标类型',
      },
      rules: 'required',
    },
    {
      fieldName: 'objectType',
      label: '对象类型',
      component: 'Select',
      componentProps: {
        options: objectTypeOptions,
        placeholder: '请选择对象类型',
      },
      rules: 'required',
    },
    {
      fieldName: 'deptObjectId',
      label: '目标对象',
      component: 'ApiTreeSelect',
      componentProps: {
        api: async () => handleTree(await getSimpleDeptList()),
        labelField: 'name',
        valueField: 'id',
        childrenField: 'children',
        defaultExpandAll: true,
        checkStrictly: true,
        placeholder: '请选择部门',
      },
      dependencies: {
        triggerFields: ['objectType'],
        show: (values) =>
          values.objectType === PerformanceConfigObjectTypeEnum.DEPT,
      },
    },
    {
      fieldName: 'userObjectId',
      label: '目标对象',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleUserList,
        clearable: true,
        filterable: true,
        labelField: 'nickname',
        valueField: 'id',
        placeholder: '请选择员工',
      },
      dependencies: {
        triggerFields: ['objectType'],
        show: (values) =>
          values.objectType === PerformanceConfigObjectTypeEnum.USER,
      },
    },
    ...monthFields.map((item) => ({
      fieldName: item.prop,
      label: item.label,
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        min: 0,
        precision: 2,
        controlsPosition: 'right',
        step: 1000,
      },
    })),
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<CrmPerformanceConfigRespVO>['columns'] {
  return [
    { field: 'year', title: '年份', width: 90, fixed: 'left' },
    {
      field: 'objectType',
      title: '对象类型',
      width: 100,
      fixed: 'left',
      slots: { default: 'objectType' },
    },
    {
      field: 'objectName',
      title: '目标对象',
      minWidth: 140,
      fixed: 'left',
    },
    {
      field: 'bizType',
      title: '目标类型',
      width: 100,
      slots: { default: 'bizType' },
    },
    ...monthFields.map((item) => ({
      field: item.prop,
      title: item.label,
      formatter: 'formatYuan',
      width: 120,
    })),
    {
      field: 'yearTargetPrice',
      title: '年度目标',
      formatter: 'formatYuan',
      width: 140,
    },
    {
      field: 'createTime',
      title: '创建时间',
      formatter: 'formatDateTime',
      width: 180,
    },
    {
      title: '操作',
      width: 140,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 获得目标类型名称 */
export function getBizTypeLabel(value: BizTypeEnum) {
  return bizTypeOptions.find((item) => item.value === value)?.label || '';
}

/** 获得对象类型名称 */
export function getObjectTypeLabel(value: PerformanceConfigObjectTypeEnum) {
  return objectTypeOptions.find((item) => item.value === value)?.label || '';
}

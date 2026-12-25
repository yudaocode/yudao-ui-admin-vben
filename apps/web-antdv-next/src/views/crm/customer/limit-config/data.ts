import type { VbenFormSchema } from '@vben/common-ui';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmCustomerLimitConfigRespVO } from '#/api/crm/customer/limit-config';

import { markRaw } from 'vue';

import { DICT_TYPE, LimitConfType } from '@vben/constants';
import { getBoolDictOptions } from '@vben/hooks';

import { DeptSelect } from '#/views/system/dept/components';
import { UserSelect } from '#/views/system/user/components';

/** 新增/修改的表单 */
export function useFormSchema(confType: LimitConfType): VbenFormSchema[] {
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
      fieldName: 'type',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'userIds',
      label: '规则适用人群',
      component: markRaw(UserSelect),
      modelPropName: 'modelValue',
      componentProps: {
        mode: 'multiple',
        allowClear: true,
        placeholder: '请选择规则适用人群',
      },
    },
    {
      fieldName: 'deptIds',
      label: '规则适用部门',
      component: markRaw(DeptSelect),
      modelPropName: 'modelValue',
      componentProps: {
        multiple: true,
        placeholder: '请选择规则适用部门',
        treeDefaultExpandAll: true,
      },
    },
    {
      fieldName: 'maxCount',
      label:
        confType === LimitConfType.CUSTOMER_QUANTITY_LIMIT
          ? '拥有客户数上限'
          : '锁定客户数上限',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        placeholder: `请输入${
          LimitConfType.CUSTOMER_QUANTITY_LIMIT === confType
            ? '拥有客户数上限'
            : '锁定客户数上限'
        }`,
      },
      rules: 'required',
    },
    {
      fieldName: 'dealCountEnabled',
      label: '成交客户是否占用拥有客户数',
      component: 'RadioGroup',
      componentProps: {
        options: getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      dependencies: {
        triggerFields: [''],
        show: () => confType === LimitConfType.CUSTOMER_QUANTITY_LIMIT,
      },
      defaultValue: false,
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(
  confType: LimitConfType,
): VxeTableGridOptions<CrmCustomerLimitConfigRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      fixed: 'left',
    },
    {
      field: 'users',
      title: '规则适用人群',
      formatter: ({ cellValue }) =>
        cellValue.map((user: any) => user.nickname).join(','),
    },
    {
      field: 'depts',
      title: '规则适用部门',
      formatter: ({ cellValue }) =>
        cellValue.map((dept: any) => dept.name).join(','),
    },
    {
      field: 'maxCount',
      title:
        confType === LimitConfType.CUSTOMER_QUANTITY_LIMIT
          ? '拥有客户数上限'
          : '锁定客户数上限',
    },
    {
      field: 'dealCountEnabled',
      title: '成交客户是否占用拥有客户数',
      visible: confType === LimitConfType.CUSTOMER_QUANTITY_LIMIT,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.INFRA_BOOLEAN_STRING },
      },
    },
    {
      field: 'createTime',
      title: '创建时间',
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

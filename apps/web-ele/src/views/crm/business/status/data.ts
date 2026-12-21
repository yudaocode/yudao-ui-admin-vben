import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmBusinessStatusRespVO } from '#/api/crm/business/status';

import { handleTree } from '@vben/utils';

import { getSimpleDeptList } from '#/api/system/dept';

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
      fieldName: 'name',
      label: '状态组名',
      component: 'Input',
      rules: 'required',
      componentProps: {
        placeholder: '请输入状态组名',
      },
    },
    {
      fieldName: 'deptIds',
      label: '应用部门',
      component: 'ApiTreeSelect',
      componentProps: {
        api: async () => {
          const data = await getSimpleDeptList();
          return handleTree(data);
        },
        multiple: true,
        labelField: 'name',
        valueField: 'id',
        childrenField: 'children',
        placeholder: '请选择应用部门',
        defaultExpandAll: true,
      },
      help: '不选择部门时，默认全公司生效',
    },
    {
      fieldName: 'statuses',
      label: '阶段设置',
      component: 'Input',
      rules: 'required',
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<CrmBusinessStatusRespVO>['columns'] {
  return [
    {
      field: 'name',
      title: '状态组名',
    },
    {
      field: 'deptNames',
      title: '应用部门',
      formatter: ({ cellValue }) =>
        cellValue?.length > 0 ? cellValue.join(' ') : '全公司',
    },
    {
      field: 'creator',
      title: '创建人',
    },
    {
      field: 'createTime',
      title: '创建时间',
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

/** 商机阶段编辑表格的字段 */
export function useFormColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'endStatus',
      title: '阶段',
      minWidth: 100,
      slots: { default: 'endStatus' },
    },
    {
      field: 'name',
      title: '阶段名称',
      minWidth: 100,
      slots: { default: 'name' },
    },
    {
      field: 'percent',
      title: '赢单率（%）',
      minWidth: 100,
      slots: { default: 'percent' },
    },
    {
      title: '操作',
      width: 130,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

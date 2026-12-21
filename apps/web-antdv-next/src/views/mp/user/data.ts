import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MpUserRespVO } from '#/api/mp/user';

import { getSimpleTagList } from '#/api/mp/tag';

/** 修改的表单 */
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
      fieldName: 'nickname',
      label: '昵称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入昵称',
      },
    },
    {
      fieldName: 'tagIds',
      label: '标签',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleTagList,
        labelField: 'name',
        valueField: 'tagId',
        mode: 'multiple',
        placeholder: '请选择标签',
      },
      defaultValue: [],
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'TextArea',
      componentProps: {
        placeholder: '请输入备注',
      },
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'accountId',
      label: '公众号',
      component: 'Input',
    },
    {
      fieldName: 'openid',
      label: '用户标识',
      component: 'Input',
      componentProps: {
        placeholder: '请输入用户标识',
        allowClear: true,
      },
    },
    {
      fieldName: 'nickname',
      label: '昵称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入昵称',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<MpUserRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      minWidth: 100,
    },
    {
      field: 'openid',
      title: '用户标识',
      minWidth: 260,
    },
    {
      field: 'headImageUrl',
      title: '用户头像',
      minWidth: 80,
      cellRender: {
        name: 'CellImage',
      },
    },
    {
      field: 'nickname',
      title: '昵称',
      minWidth: 120,
    },
    {
      field: 'remark',
      title: '备注',
      minWidth: 120,
    },
    {
      field: 'tagIds',
      title: '标签',
      minWidth: 200,
      slots: { default: 'tagIds' },
    },
    {
      field: 'subscribeStatus',
      title: '订阅状态',
      minWidth: 100,
      align: 'center',
      formatter: ({ cellValue }) => (cellValue === 0 ? '已订阅' : '未订阅'),
    },
    {
      field: 'subscribeTime',
      title: '订阅时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 80,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

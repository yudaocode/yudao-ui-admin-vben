import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiWorkflowRespVO } from '#/api/ai1/workflow';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

/** 列表的搜索表单：我的工作流、工作流管理共用 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入工作流名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'code',
      label: '标识',
      component: 'Input',
      componentProps: {
        placeholder: '请输入工作流标识',
        allowClear: true,
      },
    },
    {
      fieldName: 'published',
      label: '发布状态',
      component: 'Select',
      componentProps: {
        options: [
          { label: '已发布', value: true },
          { label: '未发布', value: false },
        ],
        placeholder: '请选择发布状态',
        allowClear: true,
      },
    },
    {
      fieldName: 'publicStatus',
      label: '公开状态',
      component: 'Select',
      componentProps: {
        options: [
          { label: '已公开', value: true },
          { label: '未公开', value: false },
        ],
        placeholder: '请选择公开状态',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择状态',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段；manager 为工作流管理，多出所属用户列 */
export function useGridColumns(
  manager = false,
): VxeTableGridOptions<AiWorkflowRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      width: 80,
    },
    {
      field: 'name',
      title: '名称',
      minWidth: 140,
      showOverflow: 'tooltip',
    },
    {
      field: 'code',
      title: '标识',
      minWidth: 140,
      showOverflow: 'tooltip',
    },
    {
      field: 'remark',
      title: '备注',
      minWidth: 160,
      showOverflow: 'tooltip',
    },
    ...(manager
      ? [
          {
            field: 'userNickname',
            title: '所属用户',
            minWidth: 100,
            formatter: ({ row }: { row: AiWorkflowRespVO }) =>
              row.userNickname || `${row.userId ?? ''}`,
          },
        ]
      : []),
    {
      field: 'nodeCount',
      title: '节点 / 连线',
      width: 100,
      align: 'center',
      formatter: ({ row }) => `${row.nodeCount ?? 0} / ${row.edgeCount ?? 0}`,
    },
    {
      field: 'version',
      title: '发布状态',
      width: 110,
      align: 'center',
      slots: { default: 'version' },
    },
    {
      field: 'publicStatus',
      title: '公开状态',
      width: 90,
      align: 'center',
      slots: { default: 'publicStatus' },
    },
    {
      field: 'status',
      title: '状态',
      width: 80,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      field: 'updateTime',
      title: '更新时间',
      width: 170,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: manager ? 200 : 260,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

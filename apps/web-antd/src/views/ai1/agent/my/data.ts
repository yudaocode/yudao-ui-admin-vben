import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiAgentApi } from '#/api/ai1/agent';

import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: 'Agent 名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入 Agent 名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'category',
      label: '分类',
      component: 'Select',
      componentProps: {
        options: getDictOptions(DICT_TYPE.AI_AGENT_CATEGORY, 'number'),
        placeholder: '请选择分类',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getDictOptions(DICT_TYPE.COMMON_STATUS, 'number'),
        placeholder: '请选择状态',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiAgentApi.Agent>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      width: 70,
    },
    {
      field: 'avatar',
      title: '头像',
      width: 70,
      slots: { default: 'avatar' },
    },
    {
      field: 'name',
      title: 'Agent 名称',
      minWidth: 120,
    },
    {
      field: 'description',
      title: '简介',
      minWidth: 160,
    },
    {
      field: 'category',
      title: '分类',
      width: 90,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_AGENT_CATEGORY },
      },
    },
    {
      field: 'modelName',
      title: '模型',
      minWidth: 160,
      formatter: ({ row }) =>
        `${row.providerName || '-'} / ${row.modelName || '-'}`,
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
      field: 'createTime',
      title: '创建时间',
      width: 170,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 220,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

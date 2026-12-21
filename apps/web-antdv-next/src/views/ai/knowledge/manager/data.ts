import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiKnowledgeRespVO } from '#/api/ai/knowledge';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { getRangePickerDefaultProps } from '#/utils';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '知识库名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入知识库名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '是否启用',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        placeholder: '请选择是否启用',
        allowClear: true,
      },
    },
    {
      fieldName: 'publicStatus',
      label: '是否公开',
      component: 'Select',
      componentProps: {
        options: [
          { label: '已公开', value: true },
          { label: '未公开', value: false },
        ],
        placeholder: '请选择是否公开',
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

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiKnowledgeRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      minWidth: 80,
    },
    {
      field: 'name',
      title: '知识库名称',
      minWidth: 150,
    },
    {
      field: 'description',
      title: '知识库描述',
      minWidth: 200,
    },
    {
      field: 'embeddingModel',
      title: '向量化模型',
      minWidth: 150,
    },
    {
      field: 'status',
      title: '是否启用',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      field: 'ownerName',
      title: '创建者',
      minWidth: 110,
      formatter: ({ row }) => row.ownerName || `用户#${row.userId}`,
    },
    {
      field: 'publicStatus',
      title: '公开状态',
      minWidth: 100,
      slots: { default: 'publicStatus' },
    },
    {
      field: 'agentNames',
      title: '引用 Agent',
      minWidth: 180,
      slots: { default: 'agentNames' },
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

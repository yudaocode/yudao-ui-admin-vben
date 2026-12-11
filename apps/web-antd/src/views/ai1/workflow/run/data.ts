import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiWorkflowRunApi } from '#/api/ai1/workflow/run';

import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';

import { getRangePickerDefaultProps } from '#/utils';
import { formatWorkflowDuration } from '#/views/ai1/utils/format';

/** 运行记录的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getDictOptions(DICT_TYPE.AI_WORKFLOW_RUN_STATUS, 'number'),
        placeholder: '全部',
        allowClear: true,
      },
    },
    {
      fieldName: 'startTime',
      label: '开始时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
  ];
}

/** 运行记录的字段 */
export function useGridColumns(): VxeTableGridOptions<AiWorkflowRunApi.Run>['columns'] {
  return [
    {
      field: 'id',
      title: '运行编号',
      minWidth: 130,
    },
    {
      field: 'status',
      title: '状态',
      width: 90,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_WORKFLOW_RUN_STATUS },
      },
    },
    {
      field: 'startTime',
      title: '开始时间',
      width: 170,
      formatter: 'formatDateTime',
    },
    {
      field: 'duration',
      title: '耗时',
      width: 90,
      align: 'right',
      formatter: ({ cellValue }) => formatWorkflowDuration(cellValue),
    },
    {
      field: 'errorMessage',
      title: '错误信息',
      minWidth: 200,
      showOverflow: 'tooltip',
    },
    {
      title: '操作',
      width: 130,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

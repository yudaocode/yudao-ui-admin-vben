import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiWorkflowRunRespVO } from '#/api/ai1/workflow/run';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { formatMsDuration } from '@vben/utils';

import { getRangePickerDefaultProps } from '#/utils';

/** 运行记录的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_WORKFLOW_RUN_STATUS),
        placeholder: '全部',
        allowClear: true,
      },
    },
    {
      fieldName: 'debug',
      label: '运行类型',
      component: 'Select',
      componentProps: {
        options: [
          { label: '正式运行', value: false },
          { label: '草稿调试', value: true },
        ],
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
export function useGridColumns(): VxeTableGridOptions<AiWorkflowRunRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '运行编号',
      minWidth: 130,
    },
    {
      field: 'workflowName',
      title: '工作流',
      minWidth: 140,
      visible: false,
      formatter: ({ row }) => row.workflowName || `#${row.workflowId}`,
    },
    {
      field: 'version',
      title: '运行类型',
      width: 130,
      align: 'center',
      slots: { default: 'version' },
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
      formatter: ({ cellValue }) => formatMsDuration(cellValue),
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

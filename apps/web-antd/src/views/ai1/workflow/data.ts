import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiWorkflowApi } from '#/api/ai1/workflow';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '流程名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入流程名称',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<AiWorkflowApi.Workflow>['columns'] {
  return [
    {
      field: 'name',
      title: '流程名称',
      minWidth: 180,
    },
    {
      field: 'code',
      title: '流程标识',
      minWidth: 150,
    },
    {
      field: 'remark',
      title: '备注',
      minWidth: 220,
      showOverflow: 'tooltip',
    },
    {
      title: '操作',
      width: 96,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

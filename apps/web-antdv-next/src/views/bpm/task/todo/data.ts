import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { BpmTaskRespVO } from '#/api/bpm/task';

import { markRaw } from 'vue';

import { CommonStatusEnum } from '@vben/constants';

import { getRangePickerDefaultProps } from '#/utils';
import { CategorySelect } from '#/views/bpm/category/components';
import { ProcessDefinitionSelect } from '#/views/bpm/model/definition/components';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '任务名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入任务名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'processDefinitionKey',
      label: '所属流程',
      component: markRaw(ProcessDefinitionSelect),
      modelPropName: 'modelValue',
      componentProps: {
        placeholder: '请选择流程定义',
        allowClear: true,
      },
    },
    {
      fieldName: 'category',
      label: '流程分类',
      component: markRaw(CategorySelect),
      modelPropName: 'modelValue',
      componentProps: {
        status: CommonStatusEnum.ENABLE,
        placeholder: '请输入流程分类',
        allowClear: true,
      },
    },
    {
      fieldName: 'createTime',
      label: '发起时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<BpmTaskRespVO>['columns'] {
  return [
    {
      field: 'processInstance.name',
      title: '流程',
      minWidth: 200,
    },
    {
      field: 'processInstance.summary',
      title: '摘要',
      minWidth: 200,
      formatter: ({ cellValue }) =>
        cellValue && cellValue.length > 0
          ? cellValue
              .map((item: any) => `${item.key} : ${item.value}`)
              .join('\n')
          : '-',
    },
    {
      field: 'processInstance.startUser.nickname',
      title: '发起人',
      minWidth: 120,
    },
    {
      field: 'processInstance.createTime',
      title: '发起时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'name',
      title: '当前任务',
      minWidth: 180,
    },
    {
      field: 'createTime',
      title: '任务时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'processInstanceId',
      title: '流程编号',
      minWidth: 280,
    },
    {
      field: 'id',
      title: '任务编号',
      minWidth: 280,
    },
    {
      title: '操作',
      width: 120,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 待我修改列表的字段 */
export function useRevisionGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'processInstance.name',
      title: '流程',
      minWidth: 200,
    },
    {
      field: 'processInstance.startUser.nickname',
      title: '发起人',
      minWidth: 120,
    },
    {
      field: 'processInstance.createTime',
      title: '发起时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'name',
      title: '当前审批节点',
      minWidth: 180,
    },
    {
      field: 'reason',
      title: '退回原因',
      minWidth: 240,
      showOverflow: 'tooltip',
    },
    {
      field: 'processInstanceId',
      title: '流程编号',
      minWidth: 280,
    },
    {
      field: 'id',
      title: '任务编号',
      minWidth: 280,
    },
    {
      title: '操作',
      width: 120,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

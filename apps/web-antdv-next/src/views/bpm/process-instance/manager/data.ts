import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { BpmProcessInstanceRespVO } from '#/api/bpm/process-instance';

import { markRaw } from 'vue';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { getRangePickerDefaultProps } from '#/utils';
import { CategorySelect } from '#/views/bpm/category/components';
import { ProcessDefinitionSelect } from '#/views/bpm/model/definition/components';
import { UserSelect } from '#/views/system/user/components';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'startUserId',
      label: '发起人',
      component: markRaw(UserSelect),
      modelPropName: 'modelValue',
      componentProps: {
        placeholder: '请选择发起人',
        allowClear: true,
      },
    },
    {
      fieldName: 'name',
      label: '流程名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入流程名称',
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
      fieldName: 'status',
      label: '流程状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS),
        placeholder: '请选择流程状态',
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
export function useGridColumns(): VxeTableGridOptions<BpmProcessInstanceRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '流程编号',
      minWidth: 320,
      fixed: 'left',
    },
    {
      field: 'name',
      title: '流程名称',
      minWidth: 200,
      fixed: 'left',
    },
    {
      field: 'categoryName',
      title: '流程分类',
      minWidth: 120,
      fixed: 'left',
    },
    {
      field: 'startUser.nickname',
      title: '流程发起人',
      minWidth: 120,
    },
    {
      field: 'startUser.deptName',
      title: '发起部门',
      minWidth: 120,
    },
    {
      field: 'status',
      title: '流程状态',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS },
      },
    },
    {
      field: 'startTime',
      title: '发起时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'endTime',
      title: '结束时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'durationInMillis',
      title: '流程耗时',
      minWidth: 180,
      formatter: 'formatDuration',
    },
    {
      field: 'tasks',
      title: '当前审批任务',
      minWidth: 320,
      slots: { default: 'tasks' },
    },
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

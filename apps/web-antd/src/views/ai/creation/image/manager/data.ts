import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiImageRespVO } from '#/api/ai/creation/image';
import type { UserSimpleRespVO } from '#/api/system/user';

import { markRaw } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import {
  getBoolDictOptions,
  getIntDictOptions,
  getStringDictOptions,
} from '@vben/hooks';

import { getSimpleUserList } from '#/api/system/user';
import { getRangePickerDefaultProps } from '#/utils';
import { UserSelect } from '#/views/system/user/components';

let userList: UserSimpleRespVO[] = [];

/** 刷新列表关联数据 */
export async function refreshGridRelatedData() {
  userList = await getSimpleUserList().catch(() => []);
  return userList;
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'userId',
      label: '用户编号',
      component: markRaw(UserSelect),
      modelPropName: 'modelValue',
      componentProps: {
        placeholder: '请选择用户编号',
        allowClear: true,
      },
    },
    {
      fieldName: 'platform',
      label: '平台',
      component: 'Select',
      componentProps: {
        placeholder: '请选择平台',
        allowClear: true,
        options: getStringDictOptions(DICT_TYPE.AI_PLATFORM),
      },
    },
    {
      fieldName: 'mode',
      label: '生成方式',
      component: 'Select',
      componentProps: {
        placeholder: '请选择生成方式',
        allowClear: true,
        options: getIntDictOptions(DICT_TYPE.AI_IMAGE_MODE),
      },
    },
    {
      fieldName: 'prompt',
      label: '提示词',
      component: 'Input',
      componentProps: {
        placeholder: '请输入提示词',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '绘画状态',
      component: 'Select',
      componentProps: {
        placeholder: '请选择绘画状态',
        allowClear: true,
        options: getIntDictOptions(DICT_TYPE.AI_IMAGE_STATUS),
      },
    },
    {
      fieldName: 'publicStatus',
      label: '是否发布',
      component: 'Select',
      componentProps: {
        placeholder: '请选择是否发布',
        allowClear: true,
        options: getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING),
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
export function useGridColumns(): VxeTableGridOptions<AiImageRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      minWidth: 180,
      fixed: 'left',
    },
    {
      field: 'picUrl',
      title: '图片',
      minWidth: 110,
      fixed: 'left',
      cellRender: {
        name: 'CellImage',
      },
    },
    {
      field: 'userId',
      title: '用户',
      minWidth: 180,
      formatter: ({ cellValue }) =>
        userList.find((user) => user.id === cellValue)?.nickname ?? '',
    },
    {
      field: 'mode',
      title: '生成方式',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_IMAGE_MODE },
      },
    },
    {
      field: 'platform',
      title: '平台',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_PLATFORM },
      },
    },
    {
      field: 'model',
      title: '模型',
      minWidth: 180,
    },
    {
      field: 'status',
      title: '绘画状态',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.AI_IMAGE_STATUS },
      },
    },
    {
      field: 'progress',
      title: '进度',
      minWidth: 80,
      formatter: ({ cellValue }) => `${cellValue ?? 0}%`,
    },
    {
      field: 'parentId',
      title: '来源',
      minWidth: 100,
      slots: { default: 'parentId' },
    },
    {
      minWidth: 100,
      title: '是否发布',
      field: 'publicStatus',
      align: 'center',
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.INFRA_BOOLEAN_STRING },
      },
    },
    {
      field: 'prompt',
      title: '提示词',
      minWidth: 180,
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'errorMessage',
      title: '错误信息',
      minWidth: 180,
    },
    {
      field: 'taskId',
      title: '任务编号',
      minWidth: 180,
    },
    {
      title: '操作',
      width: 120,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

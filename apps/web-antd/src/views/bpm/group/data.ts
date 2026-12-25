import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  BpmUserGroupRespVO,
  BpmUserGroupSaveReqVO,
} from '#/api/bpm/user-group';
import type { UserSimpleRespVO } from '#/api/system/user';

import { h, markRaw } from 'vue';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { Tag } from 'ant-design-vue';

import { z } from '#/adapter/form';
import { getSimpleUserList } from '#/api/system/user';
import { getRangePickerDefaultProps } from '#/utils';
import { UserSelect } from '#/views/system/user/components';

let userList: UserSimpleRespVO[] = []; // 关联数据

/** 刷新列表关联数据 */
export async function refreshGridRelatedData() {
  userList = await getSimpleUserList();
}

/** 新增/修改的表单 */
export function useFormSchema(): VbenFormSchema<BpmUserGroupSaveReqVO>[] {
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
      fieldName: 'name',
      label: '组名',
      component: 'Input',
      componentProps: {
        placeholder: '请输入组名',
      },
      rules: 'required',
    },
    {
      fieldName: 'description',
      label: '描述',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入描述',
      },
    },
    {
      fieldName: 'userIds',
      label: '成员',
      component: markRaw(UserSelect),
      modelPropName: 'modelValue',
      componentProps: {
        placeholder: '请选择成员',
        mode: 'multiple',
      },
      rules: z
        .array(
          z.union([
            z.number(),
            z.string().regex(/^(0|[1-9]\d*)$/, '请选择有效记录'),
          ]),
        )
        .min(1, '请选择成员')
        .default([]),
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        buttonStyle: 'solid',
        optionType: 'button',
      },
      rules: z.number().default(CommonStatusEnum.ENABLE),
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '组名',
      component: 'Input',
      componentProps: {
        placeholder: '请输入组名',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        placeholder: '请选择状态',
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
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
export function useGridColumns(): VxeTableGridOptions<BpmUserGroupRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '编号',
      minWidth: 100,
    },
    {
      field: 'name',
      title: '组名',
      minWidth: 200,
    },
    {
      field: 'description',
      title: '描述',
      minWidth: 200,
    },
    {
      field: 'userIds',
      title: '成员',
      minWidth: 200,
      slots: {
        default: ({ row }) => {
          const userIds = row.userIds || [];
          return userIds.map((userId: number) =>
            h(
              Tag,
              {
                color: 'blue',
                class: 'mr-1',
              },
              () => userList.find((u) => u.id === userId)?.nickname,
            ),
          );
        },
      },
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

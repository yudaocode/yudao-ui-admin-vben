import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  DeptRespVO,
  DeptSaveReqVO,
  DeptSimpleRespVO,
} from '#/api/system/dept';
import type { UserSimpleRespVO } from '#/api/system/user';

import { markRaw } from 'vue';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { EMAIL_REGEX, handleTree } from '@vben/utils';

import { z } from '#/adapter/form';
import { getSimpleDeptList } from '#/api/system/dept';
import { getSimpleUserList } from '#/api/system/user';
import { UserSelect } from '#/views/system/user/components';

let userList: UserSimpleRespVO[] = []; // 关联数据

/** 加载用户精简列表 */
export async function loadUserList() {
  userList = await getSimpleUserList();
}

/** 新增/修改的表单 */
export function useFormSchema(): VbenFormSchema<DeptSaveReqVO>[] {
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
      fieldName: 'parentId',
      label: '上级部门',
      component: 'ApiTreeSelect',
      componentProps: {
        allowClear: true,
        api: async () => {
          const data = await getSimpleDeptList();
          if (data.length === 0 || data.some((dept) => dept.parentId === 0)) {
            data.unshift({ id: 0, name: '顶级部门' } as DeptSimpleRespVO);
          }
          return handleTree(data);
        },
        labelField: 'name',
        valueField: 'id',
        childrenField: 'children',
        placeholder: '请选择上级部门',
        treeDefaultExpandAll: true,
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'name',
      label: '部门名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入部门名称',
      },
      rules: 'required',
    },
    {
      fieldName: 'sort',
      label: '显示顺序',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        min: 0,
        placeholder: '请输入显示顺序',
      },
      rules: 'required',
    },
    {
      fieldName: 'leaderUserId',
      label: '负责人',
      component: markRaw(UserSelect),
      modelPropName: 'modelValue',
      componentProps: {
        placeholder: '请选择负责人',
        allowClear: true,
      },
      rules: z
        .union([
          z.number(),
          z.string().regex(/^(0|[1-9]\d*)$/, '请选择有效记录'),
        ])
        .optional(),
    },
    {
      fieldName: 'phone',
      label: '联系电话',
      component: 'Input',
      componentProps: {
        maxlength: 11,
        placeholder: '请输入联系电话',
      },
      rules: 'mobile',
    },
    {
      fieldName: 'email',
      label: '邮箱',
      component: 'Input',
      componentProps: {
        placeholder: '请输入邮箱',
      },
      rules: z
        .string()
        .regex(EMAIL_REGEX, '邮箱格式不正确')
        .or(z.literal(''))
        .optional(),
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

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<DeptRespVO>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'name',
      title: '部门名称',
      minWidth: 150,
      align: 'left',
      fixed: 'left',
      treeNode: true,
    },
    {
      field: 'leaderUserId',
      title: '负责人',
      minWidth: 150,
      formatter: ({ cellValue }) =>
        userList.find((user) => user.id === cellValue)?.nickname ?? '',
    },
    {
      field: 'sort',
      title: '显示顺序',
      minWidth: 100,
    },
    {
      field: 'status',
      title: '部门状态',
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
      width: 220,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '部门名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入部门名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
        allowClear: true,
        placeholder: '请选择状态',
      },
    },
  ];
}

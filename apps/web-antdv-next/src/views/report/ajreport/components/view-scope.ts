import type { VbenFormSchema } from '#/adapter/form';

import { markRaw } from 'vue';

import { AJ_VIEW_SCOPE } from '@vben/plugins/ajreport';

import { getSimpleRoleList } from '#/api/system/role';
import { UserDialogSelect } from '#/views/system/user/components';

/**
 * 报表的「可见范围」表单项（数据报表、大屏的新增/编辑表单共用）：
 * 单选全部/指定；指定时选用户、角色，创建人始终可见。有更新权限、能打开这张报表的人都可以改
 */
export function useViewScopeFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'viewScope',
      label: '可见范围',
      component: 'RadioGroup',
      componentProps: {
        options: [
          { label: '全部', value: AJ_VIEW_SCOPE.ALL },
          { label: '指定', value: AJ_VIEW_SCOPE.SPECIFIED },
        ],
      },
      defaultValue: AJ_VIEW_SCOPE.ALL,
      help: '创建人始终可见',
    },
    {
      fieldName: 'viewUserIds',
      label: '可见用户',
      component: markRaw(UserDialogSelect),
      componentProps: {
        multiple: true,
        placeholder: '请选择可见用户',
      },
      dependencies: {
        triggerFields: ['viewScope'],
        show: (values) => values.viewScope === AJ_VIEW_SCOPE.SPECIFIED,
      },
    },
    {
      fieldName: 'viewRoleIds',
      label: '可见角色',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleRoleList,
        labelField: 'name',
        valueField: 'id',
        mode: 'multiple',
        allowClear: true,
        placeholder: '请选择可见角色',
      },
      dependencies: {
        triggerFields: ['viewScope'],
        show: (values) => values.viewScope === AJ_VIEW_SCOPE.SPECIFIED,
      },
    },
  ];
}

/** 可见范围：选「全部」时不带用户、角色 */
export function normalizeViewScope<
  T extends {
    viewRoleIds?: number[];
    viewScope?: number;
    viewUserIds?: number[];
  },
>(data: T): T {
  const specified = data.viewScope === AJ_VIEW_SCOPE.SPECIFIED;
  return {
    ...data,
    viewUserIds: specified ? (data.viewUserIds ?? []) : [],
    viewRoleIds: specified ? (data.viewRoleIds ?? []) : [],
  };
}

import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { TenantRespVO, TenantSaveReqVO } from '#/api/system/tenant';
import type { TenantPackageSimpleRespVO } from '#/api/system/tenant/package';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { z } from '#/adapter/form';
import { getSimpleTenantPackageList } from '#/api/system/tenant/package';
import { getRangePickerDefaultProps } from '#/utils';
import { buildStatusOptions } from '#/utils/format';

let tenantPackageList: TenantPackageSimpleRespVO[] = []; // 关联数据

/** 加载租户套餐精简列表 */
export async function loadTenantPackageList() {
  tenantPackageList = await getSimpleTenantPackageList();
}

/** 新增/修改的表单 */
export function useFormSchema(): VbenFormSchema<TenantSaveReqVO>[] {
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
      label: '租户名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入租户名称',
      },
      rules: 'required',
    },
    {
      fieldName: 'packageId',
      label: '租户套餐',
      component: 'ApiSelect',
      componentProps: {
        api: async () => buildStatusOptions(await getSimpleTenantPackageList()),
        labelField: 'name',
        valueField: 'id',
        placeholder: '请选择租户套餐',
      },
      rules: 'required',
    },
    {
      fieldName: 'contactName',
      label: '联系人',
      component: 'Input',
      componentProps: {
        placeholder: '请输入联系人',
      },
      rules: 'required',
    },
    {
      fieldName: 'contactMobile',
      label: '联系手机',
      component: 'Input',
      componentProps: {
        placeholder: '请输入联系手机',
      },
      rules: 'mobile',
    },
    {
      label: '用户名称',
      fieldName: 'username',
      component: 'Input',
      componentProps: {
        placeholder: '请输入用户名称',
      },
      rules: 'required',
      dependencies: {
        triggerFields: ['id'],
        show: (values) => !values.id,
        // 动态返回规则，避免推导出空串初始值并在编辑时提交
        rules: () =>
          z
            .string({ message: '请输入用户名称' })
            .min(1, '请输入用户名称')
            .min(4, '用户名称长度为 4-30 个字符')
            .max(30, '用户名称长度为 4-30 个字符')
            .regex(/^[a-zA-Z0-9]+$/, '用户名称由数字、字母组成'),
      },
    },
    {
      label: '用户密码',
      fieldName: 'password',
      component: 'Input',
      componentProps: {
        showPassword: true,
      },
      rules: 'required',
      dependencies: {
        triggerFields: ['id'],
        show: (values) => !values.id,
        // 动态返回规则，避免推导出空串初始值并在编辑时提交
        rules: () =>
          z
            .string({ message: '请输入用户密码' })
            .min(1, '请输入用户密码')
            .min(4, '密码长度不能少于 4 个字符')
            .max(16, '密码长度不能超过 16 个字符'),
      },
    },
    {
      label: '账号额度',
      fieldName: 'accountCount',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入账号额度',
        controlsPosition: 'right',
        class: '!w-full',
      },
      rules: 'required',
    },
    {
      label: '过期时间',
      fieldName: 'expireTime',
      component: 'DatePicker',
      componentProps: {
        format: 'YYYY-MM-DD',
        valueFormat: 'x',
        placeholder: '请选择过期时间',
        class: '!w-full',
      },
      rules: 'required',
    },
    {
      label: '绑定域名',
      fieldName: 'websites',
      component: 'InputTag',
      componentProps: {
        placeholder: '请输入绑定域名',
      },
    },
    {
      fieldName: 'status',
      label: '租户状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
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
      label: '租户名',
      component: 'Input',
      componentProps: {
        placeholder: '请输入租户名',
        clearable: true,
      },
    },
    {
      fieldName: 'contactName',
      label: '联系人',
      component: 'Input',
      componentProps: {
        placeholder: '请输入联系人',
        clearable: true,
      },
    },
    {
      fieldName: 'contactMobile',
      label: '联系手机',
      component: 'Input',
      componentProps: {
        placeholder: '请输入联系手机',
        clearable: true,
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        placeholder: '请选择状态',
        clearable: true,
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
      },
    },
    {
      fieldName: 'createTime',
      label: '创建时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        clearable: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<TenantRespVO>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'id',
      title: '租户编号',
      minWidth: 100,
    },
    {
      field: 'name',
      title: '租户名',
      minWidth: 180,
    },
    {
      field: 'packageId',
      title: '租户套餐',
      minWidth: 180,
      formatter: ({ cellValue }) =>
        cellValue === 0
          ? '系统租户'
          : (tenantPackageList.find((pkg) => pkg.id === cellValue)?.name ?? ''),
    },
    {
      field: 'contactName',
      title: '联系人',
      minWidth: 100,
    },
    {
      field: 'contactMobile',
      title: '联系手机',
      minWidth: 180,
    },
    {
      field: 'accountCount',
      title: '账号额度',
      minWidth: 100,
    },
    {
      field: 'expireTime',
      title: '过期时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'websites',
      title: '绑定域名',
      minWidth: 180,
    },
    {
      field: 'status',
      title: '租户状态',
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
      width: 130,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

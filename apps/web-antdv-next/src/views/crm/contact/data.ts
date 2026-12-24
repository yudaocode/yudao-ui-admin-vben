import type { Ref } from 'vue';

import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmContactRespVO } from '#/api/crm/contact';

import { markRaw } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getBoolDictOptions, getIntDictOptions } from '@vben/hooks';
import { useUserStore } from '@vben/stores';
import { EMAIL_REGEX } from '@vben/utils';

import { z } from '#/adapter/form';
import { getContactListByCustomer } from '#/api/crm/contact';
import { getSimpleCustomerList } from '#/api/crm/customer';
import { getSimpleUserList } from '#/api/system/user';
import { AreaCascader } from '#/views/system/area/components';

/** 新增/修改的表单 */
export function useFormSchema(customerLocked: Ref<boolean>): VbenFormSchema[] {
  const userStore = useUserStore();
  return [
    {
      fieldName: 'businessId',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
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
      label: '联系人姓名',
      component: 'Input',
      rules: 'required',
      componentProps: {
        placeholder: '请输入联系人姓名',
      },
    },
    {
      fieldName: 'ownerUserId',
      label: '负责人',
      component: 'ApiSelect',
      rules: 'required',
      dependencies: {
        triggerFields: ['id'],
        disabled: (values) => values.id,
      },
      componentProps: {
        api: getSimpleUserList,
        labelField: 'nickname',
        valueField: 'id',
        placeholder: '请选择负责人',
      },
      defaultValue: userStore.userInfo?.id,
    },
    {
      fieldName: 'customerId',
      label: '客户名称',
      component: 'ApiSelect',
      rules: 'required',
      componentProps: () => ({
        disabled: customerLocked.value,
        api: getSimpleCustomerList,
        labelField: 'name',
        valueField: 'id',
        placeholder: '请选择客户',
      }),
      dependencies: {
        triggerFields: ['customerId'],
        componentProps: (_values, form) => ({
          onChange: () => form.setFieldValue('parentId', undefined),
        }),
      },
    },
    {
      fieldName: 'mobile',
      label: '手机',
      component: 'Input',
      rules: 'mobile',
      componentProps: {
        placeholder: '请输入手机号',
      },
    },
    {
      fieldName: 'telephone',
      label: '电话',
      component: 'Input',
      componentProps: {
        placeholder: '请输入电话',
      },
    },
    {
      fieldName: 'email',
      label: '邮箱',
      component: 'Input',
      rules: z
        .string()
        .regex(EMAIL_REGEX, '邮箱格式不正确')
        .or(z.literal(''))
        .nullish(),
      componentProps: {
        placeholder: '请输入邮箱',
      },
    },
    {
      fieldName: 'wechat',
      label: '微信',
      component: 'Input',
      componentProps: {
        placeholder: '请输入微信',
      },
    },
    {
      fieldName: 'qq',
      label: 'QQ',
      component: 'Input',
      componentProps: {
        placeholder: '请输入QQ',
      },
    },
    {
      fieldName: 'post',
      label: '职位',
      component: 'Input',
      componentProps: {
        placeholder: '请输入职位',
      },
    },
    {
      fieldName: 'master',
      label: '关键决策人',
      component: 'RadioGroup',
      componentProps: {
        options: getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING),
        placeholder: '请选择是否关键决策人',
        buttonStyle: 'solid',
        optionType: 'button',
      },
      defaultValue: false,
    },
    {
      fieldName: 'sex',
      label: '性别',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX),
        placeholder: '请选择性别',
      },
    },
    {
      fieldName: 'parentId',
      label: '直属上级',
      component: 'Select',
      componentProps: {
        options: [],
        placeholder: '请选择直属上级',
      },
      dependencies: {
        triggerFields: ['customerId', 'id'],
        disabled: (values) => !values.customerId,
        async componentProps(values) {
          if (!values.customerId) {
            return {
              options: [],
              placeholder: '请先选择客户',
            };
          }
          const contacts = await getContactListByCustomer(values.customerId);
          return {
            options: contacts.map((item) => ({
              disabled: item.id === values.id,
              label: item.name,
              value: item.id,
            })),
            placeholder: '请选择直属上级',
          };
        },
      },
    },
    {
      fieldName: 'areaId',
      label: '地址',
      component: markRaw(AreaCascader),
      componentProps: {
        allowClear: true,
        class: '!w-full',
        placeholder: '请选择地址',
        showSearch: true,
      },
    },
    {
      fieldName: 'detailAddress',
      label: '详细地址',
      component: 'Input',
      componentProps: {
        placeholder: '请输入详细地址',
      },
    },
    {
      fieldName: 'contactNextTime',
      label: '下次联系时间',
      component: 'DatePicker',
      componentProps: {
        showTime: true,
        format: 'YYYY-MM-DD HH:mm:ss',
        valueFormat: 'x',
        placeholder: '请选择下次联系时间',
      },
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'TextArea',
      componentProps: {
        placeholder: '请输入备注',
      },
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'customerId',
      label: '客户',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleCustomerList,
        labelField: 'name',
        valueField: 'id',
        placeholder: '请选择客户',
        allowClear: true,
      },
    },
    {
      fieldName: 'name',
      label: '姓名',
      component: 'Input',
      componentProps: {
        placeholder: '请输入联系人姓名',
        allowClear: true,
      },
    },
    {
      fieldName: 'mobile',
      label: '手机号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入手机号',
        allowClear: true,
      },
    },
    {
      fieldName: 'telephone',
      label: '电话',
      component: 'Input',
      componentProps: {
        placeholder: '请输入电话',
        allowClear: true,
      },
    },
    {
      fieldName: 'wechat',
      label: '微信',
      component: 'Input',
      componentProps: {
        placeholder: '请输入微信',
        allowClear: true,
      },
    },
    {
      fieldName: 'email',
      label: '电子邮箱',
      component: 'Input',
      componentProps: {
        placeholder: '请输入电子邮箱',
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<CrmContactRespVO>['columns'] {
  return [
    {
      field: 'name',
      title: '联系人姓名',
      fixed: 'left',
      minWidth: 240,
      slots: { default: 'name' },
    },
    {
      field: 'customerName',
      title: '客户名称',
      fixed: 'left',
      minWidth: 240,
      slots: { default: 'customerName' },
    },
    {
      field: 'mobile',
      title: '手机',
      minWidth: 120,
    },
    {
      field: 'telephone',
      title: '电话',
      minWidth: 130,
    },
    {
      field: 'email',
      title: '邮箱',
      minWidth: 180,
    },
    {
      field: 'post',
      title: '职位',
      minWidth: 120,
    },
    {
      field: 'areaName',
      title: '地址',
      minWidth: 120,
    },
    {
      field: 'detailAddress',
      title: '详细地址',
      minWidth: 180,
    },
    {
      field: 'master',
      title: '关键决策人',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.INFRA_BOOLEAN_STRING },
      },
    },
    {
      field: 'parentId',
      title: '直属上级',
      minWidth: 120,
      slots: { default: 'parentId' },
    },
    {
      field: 'contactNextTime',
      title: '下次联系时间',
      formatter: 'formatDateTime',
      minWidth: 180,
    },
    {
      field: 'sex',
      title: '性别',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.SYSTEM_USER_SEX },
      },
    },
    {
      field: 'remark',
      title: '备注',
      minWidth: 200,
    },
    {
      field: 'contactLastTime',
      title: '最后跟进时间',
      formatter: 'formatDateTime',
      minWidth: 180,
    },
    {
      field: 'ownerUserName',
      title: '负责人',
      minWidth: 120,
    },
    {
      field: 'ownerUserDeptName',
      title: '所属部门',
      minWidth: 120,
    },
    {
      field: 'updateTime',
      title: '更新时间',
      formatter: 'formatDateTime',
      minWidth: 180,
    },
    {
      field: 'createTime',
      title: '创建时间',
      formatter: 'formatDateTime',
      minWidth: 180,
    },
    {
      field: 'creatorName',
      title: '创建人',
      minWidth: 120,
    },
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

import type { VbenFormApi, VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmReceivablePlanRespVO } from '#/api/crm/receivable/plan';

import { ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { useUserStore } from '@vben/stores';
import { formatYuan } from '@vben/utils';

import { getSimpleContractList } from '#/api/crm/contract';
import { getSimpleCustomerList } from '#/api/crm/customer';
import { getSimpleUserList } from '#/api/system/user';

/** 新增/修改的表单 */
export function useFormSchema(formApi?: VbenFormApi): VbenFormSchema[] {
  const userStore = useUserStore();
  const contractUnreceivedPrice = ref<number>();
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
      fieldName: 'period',
      label: '期数',
      component: 'Input',
      componentProps: {
        placeholder: '保存时自动生成',
        disabled: true,
      },
    },
    {
      fieldName: 'ownerUserId',
      label: '负责人',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleUserList,
        labelField: 'nickname',
        valueField: 'id',
      },
      dependencies: {
        triggerFields: ['id'],
        disabled: (values) => values.id,
      },
      defaultValue: userStore.userInfo?.id,
      rules: 'required',
    },
    {
      fieldName: 'customerId',
      label: '客户',
      component: 'ApiSelect',
      rules: 'required',
      componentProps: {
        api: getSimpleCustomerList,
        labelField: 'name',
        valueField: 'id',
        onChange: () => {
          contractUnreceivedPrice.value = undefined;
          void formApi?.setFieldValue('contractId', undefined);
        },
        placeholder: '请选择客户',
        clearable: true,
      },
      dependencies: {
        triggerFields: ['id'],
        disabled: (values) => !!values.id,
      },
    },
    {
      fieldName: 'contractId',
      label: '合同',
      component: 'Select',
      rules: 'required',
      componentProps: {
        options: [],
        placeholder: '请选择合同',
        clearable: true,
      },
      dependencies: {
        triggerFields: ['customerId', 'id'],
        disabled: (values) => !!values.id || !values.customerId,
        async componentProps(values) {
          if (!values.customerId) {
            return {
              options: [],
              placeholder: '请选择客户',
            };
          }
          const res = await getSimpleContractList(values.customerId);
          return {
            options: res.map((item) => ({
              label: item.name,
              value: item.id,
            })),
            placeholder: '请选择合同',
            onChange: (value?: number) => {
              const contract = res.find((item) => item.id === value);
              contractUnreceivedPrice.value = contract
                ? (contract.totalPrice ?? 0) -
                  (contract.totalReceivablePrice ?? 0)
                : undefined;
            },
          };
        },
      },
    },
    {
      fieldName: 'price',
      label: '计划回款金额',
      component: 'InputNumber',
      rules: 'required',
      description: () =>
        contractUnreceivedPrice.value === undefined
          ? ''
          : `合同未回款金额：${formatYuan(contractUnreceivedPrice.value)} 元`,
      componentProps: {
        placeholder: '请输入计划回款金额',
        min: 0.01,
        precision: 2,
        controlsPosition: 'right',
        class: '!w-full',
      },
    },
    {
      fieldName: 'returnTime',
      label: '计划回款日期',
      component: 'DatePicker',
      rules: 'required',
      componentProps: {
        placeholder: '请选择计划回款日期',
        valueFormat: 'x',
        format: 'YYYY-MM-DD',
        class: '!w-full',
      },
    },
    {
      fieldName: 'remindDays',
      label: '提前几天提醒',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入提前几天提醒',
        min: 0,
        controlsPosition: 'right',
        class: '!w-full',
      },
    },
    {
      fieldName: 'returnType',
      label: '回款方式',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE),
        placeholder: '请选择回款方式',
      },
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        rows: 4,
      },
      formItemClass: 'md:col-span-2',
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
        clearable: true,
      },
    },
    {
      fieldName: 'contractNo',
      label: '合同编号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入合同编号',
        clearable: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<CrmReceivablePlanRespVO>['columns'] {
  return [
    {
      title: '客户名称',
      field: 'customerName',
      minWidth: 150,
      fixed: 'left',
      slots: { default: 'customerName' },
    },
    {
      title: '合同编号',
      field: 'contractNo',
      minWidth: 200,
    },
    {
      title: '期数',
      field: 'period',
      minWidth: 150,
      slots: { default: 'period' },
    },
    {
      title: '计划回款金额（元）',
      field: 'price',
      minWidth: 160,
      formatter: 'formatYuan',
    },
    {
      title: '计划回款日期',
      field: 'returnTime',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '提前几天提醒',
      field: 'remindDays',
      minWidth: 150,
    },
    {
      title: '提醒日期',
      field: 'remindTime',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '回款方式',
      field: 'returnType',
      minWidth: 130,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE },
      },
    },
    {
      title: '备注',
      field: 'remark',
      minWidth: 120,
    },
    {
      title: '负责人',
      field: 'ownerUserName',
      minWidth: 120,
    },
    {
      title: '实际回款金额（元）',
      field: 'receivable.price',
      minWidth: 160,
      formatter: 'formatYuan',
    },
    {
      title: '实际回款日期',
      field: 'receivable.returnTime',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '未回款金额（元）',
      field: 'unpaidPrice',
      minWidth: 160,
      formatter: ({ row }) => {
        if (row.receivable) {
          return formatYuan(row.price - row.receivable.price);
        }
        return formatYuan(row.price);
      },
    },
    {
      title: '更新时间',
      field: 'updateTime',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '创建时间',
      field: 'createTime',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '创建人',
      field: 'creatorName',
      minWidth: 100,
    },
    {
      title: '操作',
      field: 'actions',
      width: 220,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

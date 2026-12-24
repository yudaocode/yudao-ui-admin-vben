import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  ErpSaleOrderItemRespVO,
  ErpSaleOrderRespVO,
} from '#/api/erp/sale/order';

import { markRaw } from 'vue';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { formatYuan } from '@vben/utils';

import { z } from '#/adapter/form';
import { getSimpleProductList } from '#/api/erp/product/product';
import { getSimpleCustomerList } from '#/api/erp/sale/customer';
import { getSimpleUserList } from '#/api/system/user';
import { getRangePickerDefaultProps } from '#/utils';
import { buildStatusOptions } from '#/utils/format';
import { ErpAccountSelect } from '#/views/erp/finance/account/components';

/** 表单类型 */
export type FormType = 'create' | 'detail' | 'edit';

/** 新增/修改的表单 */
export function useFormSchema(formType: FormType): VbenFormSchema[] {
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
      fieldName: 'no',
      label: '订单单号',
      component: 'Input',
      componentProps: {
        placeholder: '系统自动生成',
        disabled: true,
      },
    },
    {
      fieldName: 'orderTime',
      label: '订单时间',
      component: 'DatePicker',
      componentProps: {
        placeholder: '选择订单时间',
        type: 'date',
        format: 'YYYY-MM-DD',
        valueFormat: 'x',
        class: '!w-full',
      },
      rules: 'required',
    },
    {
      label: '客户',
      fieldName: 'customerId',
      component: 'ApiSelect',
      componentProps: {
        placeholder: '请选择客户',
        clearable: true,
        filterable: true,
        api: async () => buildStatusOptions(await getSimpleCustomerList()),
        labelField: 'name',
        valueField: 'id',
      },
      rules: 'required',
    },
    {
      fieldName: 'saleUserId',
      label: '销售人员',
      component: 'ApiSelect',
      componentProps: {
        placeholder: '请选择销售人员',
        clearable: true,
        filterable: true,
        api: getSimpleUserList,
        labelField: 'nickname',
        valueField: 'id',
      },
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        autosize: { minRows: 1, maxRows: 1 },
        disabled: formType === 'detail',
      },
      formItemClass: 'col-span-2',
    },
    {
      fieldName: 'fileUrl',
      label: '附件',
      component: 'FileUpload',
      componentProps: {
        maxSize: 10,
        accept: [
          'pdf',
          'doc',
          'docx',
          'xls',
          'xlsx',
          'txt',
          'jpg',
          'jpeg',
          'png',
        ],
        showDescription: formType !== 'detail',
        disabled: formType === 'detail',
      },
      formItemClass: 'col-span-3',
    },
    {
      fieldName: 'items',
      label: '销售产品清单',
      component: 'Input',
      formItemClass: 'col-span-3',
    },
    {
      fieldName: 'discountPercent',
      label: '优惠率(%)',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入优惠率',
        min: 0,
        max: 100,
        precision: 2,
        controlsPosition: 'right',
        class: '!w-full',
      },
      rules: z.number().min(0).optional(),
    },
    {
      fieldName: 'discountPrice',
      label: '付款优惠',
      component: 'InputNumber',
      componentProps: {
        placeholder: '收款优惠',
        precision: 2,
        formatter: (value) => formatYuan(value),
        disabled: true,
        controlsPosition: 'right',
        class: '!w-full',
      },
    },
    {
      fieldName: 'totalPrice',
      label: '优惠后金额',
      component: 'InputNumber',
      componentProps: {
        placeholder: '优惠后金额',
        precision: 2,
        formatter: (value) => formatYuan(value),
        disabled: true,
        controlsPosition: 'right',
        class: '!w-full',
      },
    },
    {
      fieldName: 'accountId',
      label: '结算账户',
      component: markRaw(ErpAccountSelect),
      componentProps: {
        placeholder: '请选择结算账户',
        clearable: true,
        filterable: true,
        autoSelect: formType === 'create',
      },
    },
    {
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入收取订金',
        precision: 2,
        min: 0,
        controlsPosition: 'right',
        class: '!w-full',
      },
      fieldName: 'depositPrice',
      label: '收取订金',
      rules: z.number().min(0).optional(),
    },
  ];
}

/** 表单的明细表格列 */
export function useFormItemColumns(
  disabled: boolean,
): VxeTableGridOptions['columns'] {
  return [
    { type: 'seq', title: '序号', minWidth: 50, fixed: 'left' },
    {
      field: 'productId',
      title: '产品名称',
      minWidth: 200,
      slots: { default: 'productId' },
    },
    {
      field: 'stockCount',
      title: '库存',
      minWidth: 80,
      formatter: 'formatCount',
    },
    {
      field: 'productBarCode',
      title: '条码',
      minWidth: 120,
    },
    {
      field: 'productUnitName',
      title: '单位',
      minWidth: 80,
    },
    {
      field: 'remark',
      title: '备注',
      minWidth: 150,
      slots: { default: 'remark' },
    },
    {
      field: 'count',
      title: '数量',
      minWidth: 120,
      fixed: 'right',
      slots: { default: 'count' },
    },
    {
      field: 'productPrice',
      title: '产品单价',
      minWidth: 120,
      fixed: 'right',
      slots: { default: 'productPrice' },
    },
    {
      field: 'totalProductPrice',
      title: '金额',
      minWidth: 120,
      fixed: 'right',
      formatter: 'formatYuan',
    },
    {
      field: 'taxPercent',
      title: '税率(%)',
      minWidth: 105,
      fixed: 'right',
      slots: { default: 'taxPercent' },
    },
    {
      field: 'taxPrice',
      title: '税额',
      minWidth: 120,
      fixed: 'right',
      formatter: 'formatYuan',
    },
    {
      field: 'totalPrice',
      title: '税额合计',
      minWidth: 120,
      fixed: 'right',
      formatter: 'formatYuan',
    },
    {
      title: '操作',
      width: 50,
      fixed: 'right',
      slots: { default: 'actions' },
      visible: !disabled,
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'no',
      label: '订单单号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入订单单号',
        clearable: true,
      },
    },
    {
      fieldName: 'productId',
      label: '产品',
      component: 'ApiSelect',
      componentProps: {
        placeholder: '请选择产品',
        clearable: true,
        filterable: true,
        api: () => getSimpleProductList(CommonStatusEnum.ENABLE),
        labelField: 'name',
        valueField: 'id',
      },
    },
    {
      fieldName: 'orderTime',
      label: '订单时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        clearable: true,
      },
    },
    {
      fieldName: 'customerId',
      label: '客户',
      component: 'ApiSelect',
      componentProps: {
        placeholder: '请选择客户',
        clearable: true,
        filterable: true,
        api: () => getSimpleCustomerList(CommonStatusEnum.ENABLE),
        labelField: 'name',
        valueField: 'id',
      },
    },
    {
      fieldName: 'creator',
      label: '创建人',
      component: 'ApiSelect',
      componentProps: {
        placeholder: '请选择创建人',
        clearable: true,
        filterable: true,
        api: getSimpleUserList,
        labelField: 'nickname',
        valueField: 'id',
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.ERP_AUDIT_STATUS),
        placeholder: '请选择状态',
        clearable: true,
      },
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Input',
      componentProps: {
        placeholder: '请输入备注',
        clearable: true,
      },
    },
    {
      fieldName: 'outStatus',
      label: '出库状态',
      component: 'Select',
      componentProps: {
        options: [
          { label: '未出库', value: 0 },
          { label: '部分出库', value: 1 },
          { label: '全部出库', value: 2 },
        ],
        placeholder: '请选择出库状态',
        clearable: true,
      },
    },
    {
      fieldName: 'returnStatus',
      label: '退货状态',
      component: 'Select',
      componentProps: {
        options: [
          { label: '未退货', value: 0 },
          { label: '部分退货', value: 1 },
          { label: '全部退货', value: 2 },
        ],
        placeholder: '请选择退货状态',
        clearable: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<ErpSaleOrderRespVO>['columns'] {
  return [
    {
      type: 'checkbox',
      width: 40,
      fixed: 'left',
    },
    {
      field: 'no',
      title: '订单单号',
      width: 200,
      fixed: 'left',
    },
    {
      field: 'productNames',
      title: '产品信息',
      showOverflow: 'tooltip',
      minWidth: 120,
    },
    {
      field: 'customerName',
      title: '客户',
      minWidth: 120,
    },
    {
      field: 'orderTime',
      title: '订单时间',
      width: 160,
      formatter: 'formatDate',
    },
    {
      field: 'creatorName',
      title: '创建人',
      minWidth: 120,
    },
    {
      field: 'totalCount',
      title: '总数量',
      formatter: 'formatCount',
      minWidth: 120,
    },
    {
      field: 'outCount',
      title: '出库数量',
      formatter: 'formatCount',
      minWidth: 120,
    },
    {
      field: 'returnCount',
      title: '退货数量',
      formatter: 'formatCount',
      minWidth: 120,
    },
    {
      field: 'totalProductPrice',
      title: '金额合计',
      formatter: 'formatYuan',
      minWidth: 120,
    },
    {
      field: 'totalPrice',
      title: '含税金额',
      formatter: 'formatYuan',
      minWidth: 120,
    },
    {
      field: 'depositPrice',
      title: '收取订金',
      formatter: 'formatYuan',
      minWidth: 120,
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 120,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.ERP_AUDIT_STATUS },
      },
    },
    {
      title: '操作',
      width: 260,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

/** 销售订单明细表单行（后端明细字段 + 前端计算字段） */
export type SaleOrderItemRow = {
  seq?: number; // 前端行号
  orderId?: number; // 销售订单编号
  totalProductPrice?: number; // 产品金额（前端计算）
  totalPrice?: number; // 含税金额（前端计算）
  totalTaxPrice?: number; // 含税总价（前端计算）
} & Partial<ErpSaleOrderItemRespVO>;

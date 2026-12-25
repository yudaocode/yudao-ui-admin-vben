import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ErpStockRecordRespVO } from '#/api/erp/stock/record';

import { markRaw } from 'vue';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { getRangePickerDefaultProps } from '#/utils';
import { ErpProductSelect } from '#/views/erp/product/product/components';
import { ErpWarehouseSelect } from '#/views/erp/stock/warehouse/components';

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'productId',
      label: '产品',
      component: markRaw(ErpProductSelect),
      modelPropName: 'modelValue',
      componentProps: {
        status: CommonStatusEnum.ENABLE,
        placeholder: '请选择产品',
        allowClear: true,
      },
    },
    {
      fieldName: 'warehouseId',
      label: '仓库',
      component: markRaw(ErpWarehouseSelect),
      modelPropName: 'modelValue',
      componentProps: {
        status: CommonStatusEnum.ENABLE,
        placeholder: '请选择仓库',
        allowClear: true,
      },
    },
    {
      fieldName: 'bizType',
      label: '类型',
      component: 'Select',
      componentProps: {
        placeholder: '请选择类型',
        allowClear: true,
        options: getIntDictOptions(DICT_TYPE.ERP_STOCK_RECORD_BIZ_TYPE),
      },
    },
    {
      fieldName: 'bizNo',
      label: '业务单号',
      component: 'Input',
      componentProps: {
        placeholder: '请输入业务单号',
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
export function useGridColumns(): VxeTableGridOptions<ErpStockRecordRespVO>['columns'] {
  return [
    {
      field: 'productName',
      title: '产品名称',
      minWidth: 150,
    },
    {
      field: 'categoryName',
      title: '产品分类',
      width: 120,
    },
    {
      field: 'unitName',
      title: '产品单位',
      width: 100,
    },
    {
      field: 'warehouseName',
      title: '仓库',
      width: 120,
    },
    {
      field: 'bizType',
      title: '类型',
      width: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.ERP_STOCK_RECORD_BIZ_TYPE },
      },
    },
    {
      field: 'bizNo',
      title: '出入库单号',
      width: 200,
      showOverflow: 'tooltip',
    },
    {
      field: 'createTime',
      title: '出入库日期',
      width: 180,
      formatter: 'formatDateTime',
    },
    {
      field: 'count',
      title: '出入库数量',
      width: 120,
      formatter: 'formatCount',
    },
    {
      field: 'totalCount',
      title: '库存量',
      width: 100,
      formatter: 'formatCount',
    },
    {
      field: 'creatorName',
      title: '操作人',
      width: 100,
    },
  ];
}

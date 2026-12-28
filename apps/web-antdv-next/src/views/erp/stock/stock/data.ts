import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ErpStockRespVO } from '#/api/erp/stock/stock';

import { markRaw } from 'vue';

import { CommonStatusEnum } from '@vben/constants';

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
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<ErpStockRespVO>['columns'] {
  return [
    {
      field: 'productName',
      title: '产品名称',
      minWidth: 150,
    },
    {
      field: 'unitName',
      title: '产品单位',
      minWidth: 100,
    },
    {
      field: 'categoryName',
      title: '产品分类',
      minWidth: 120,
    },
    {
      field: 'count',
      title: '库存量',
      minWidth: 100,
      formatter: 'formatCount',
    },
    {
      field: 'warehouseName',
      title: '仓库',
      minWidth: 120,
    },
  ];
}

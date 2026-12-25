import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ProductSpuRespVO } from '#/api/mall/product/spu';

import { h, markRaw } from 'vue';

import { handleTree, treeToString } from '@vben/utils';

import { Switch, Tag } from 'ant-design-vue';

import { getCategoryList } from '#/api/mall/product/category';
import { getRangePickerDefaultProps } from '#/utils';
import { ProductCategorySelect } from '#/views/mall/product/category/components';

let categoryList: any[] = []; // 关联数据

/** 刷新列表关联数据 */
export async function refreshGridRelatedData() {
  categoryList = handleTree(
    await getCategoryList({}).catch(() => []),
    'id',
    'parentId',
    'children',
  );
  return categoryList;
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '商品名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入商品名称',
        allowClear: true,
      },
    },
    {
      fieldName: 'categoryId',
      label: '商品分类',
      component: markRaw(ProductCategorySelect),
      modelPropName: 'modelValue',
      componentProps: {
        placeholder: '请选择商品分类',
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
export function useGridColumns(
  onStatusChange?: (
    newStatus: number,
    row: ProductSpuRespVO,
  ) => PromiseLike<boolean | undefined>,
): VxeTableGridOptions<
  ProductSpuRespVO & { __loading_status?: boolean }
>['columns'] {
  return [
    {
      field: 'id',
      title: '商品编号',
      fixed: 'left',
      minWidth: 100,
    },
    {
      field: 'name',
      title: '商品名称',
      fixed: 'left',
      minWidth: 200,
    },
    {
      field: 'picUrl',
      title: '商品图片',
      minWidth: 100,
      cellRender: {
        name: 'CellImage',
      },
    },
    {
      field: 'categoryId',
      title: '商品分类',
      minWidth: 150,
      formatter: ({ row }) => treeToString(categoryList, row.categoryId),
    },
    {
      field: 'status',
      title: '销售状态',
      minWidth: 100,
      slots: {
        default: ({ row }) => {
          if (row.status < 0) {
            return h(Tag, {}, () => '回收站');
          }
          // 同适配器 CellSwitch，用 __loading_<字段> 记录行内切换状态
          return h(Switch, {
            checkedValue: 1,
            unCheckedValue: 0,
            checkedChildren: '上架',
            unCheckedChildren: '下架',
            checked: row.status,
            loading: row.__loading_status ?? false,
            'onUpdate:checked': async (value: boolean | number | string) => {
              const status = Number(value);
              row.__loading_status = true;
              try {
                const result = await onStatusChange?.(status, row);
                if (result !== false) {
                  row.status = status;
                }
              } finally {
                row.__loading_status = false;
              }
            },
          });
        },
      },
    },
    {
      field: 'price',
      title: '价格(元)',
      minWidth: 100,
      formatter: 'formatFenToYuan',
    },
    {
      field: 'marketPrice',
      title: '市场价(元)',
      minWidth: 100,
      formatter: 'formatFenToYuan',
    },
    {
      field: 'costPrice',
      title: '成本价(元)',
      minWidth: 100,
      formatter: 'formatFenToYuan',
    },
    {
      field: 'salesCount',
      title: '销量',
      minWidth: 80,
    },
    {
      field: 'virtualSalesCount',
      title: '虚拟销量',
      minWidth: 100,
    },
    {
      field: 'stock',
      title: '库存',
      minWidth: 80,
    },
    {
      field: 'browseCount',
      title: '浏览量',
      minWidth: 100,
    },
    {
      field: 'sort',
      title: '排序',
      minWidth: 80,
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 160,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 300,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
